"""Ajouter les cycles de marche et les mesures de combat aux 69 feuilles cumulatives."""
import argparse
from collections import Counter
from copy import copy
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import runpy
from statistics import median
from urllib.parse import quote
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

import openpyxl
from PIL import Image

OUT = Path(__file__).resolve().parent
PASS = OUT.parent
TIDE = PASS.parent / 'tide/tracking'
ROOT = PASS.parents[3]
CQC = ROOT / 'public/cqc'
GAME = CQC / 'originals/veilbreak'
INPUT = CQC / 'data/veilbreak-content.json'
PREVIOUS = TIDE / 'CQC-Veilbreak-mouvements-20261212.xlsx'
BASE_SHA = '29845ff8627fe6b8b1ba65c04bc84b1c8eb4285cda5707c71f48b4e231e8e0a6'
PRIOR = 69
OUTPUT = OUT / 'CQC-Veilbreak-marche-20261212.xlsx'
TABS = ['Bilan de marche', 'Marche par tenue', 'Planches de marche', 'Pas par secteur',
        'Coque et appuis', 'Impacts en arène', 'Chutes des plaques', 'Effets de contact',
        'Lisibilité en combat', 'Planches et extraits']
MAIN, OUTFITS, SHEETS, STEPS, ARMOUR, HITS, PLATES, EFFECTS, MOBILE, MEDIA = TABS
PRIOR_LINKS = ['Bilan des mouvements', 'Bilan des victoires', 'Tenues à examiner']
EVIDENCE = ['walk/report.json','walk/qa.json','steps/audit.json','steps/audio/audit.json',
            'effects/probe.json','giants/report.json','menu/proof.json','ground/contacts.json','arena/arena.json','arena/mobile.json']
# Reuse the styles, without refreshing or writing any historical snapshot.
old = runpy.run_path(str(TIDE/'build.py'))
sheet, strip, link, table, data, digest, cell, unique = (
    old[k] for k in ('sheet','strip','link','table','data','digest','cell','unique'))
GOLD, PAPER, INK, WHITE, TEAL, WARN = (old[k] for k in ('GOLD','PAPER','INK','WHITE','TEAL','WARN'))
FAMILIES = ['service','extraction','after_contract','gala','chassis','retro','derive','revenant']
SURFACES = {'wet':'Sol mouillé','concrete':'Béton sec','steel':'Acier','grate':'Caillebotis',
            'lino':'Linoléum','tile':'Céramique','rubber':'Caoutchouc'}
EFFECT_NAMES = {'hit':'Contact','guard':'Blocage','parry':'Parade','shatter':'Rupture',
                'escape':'Sortie de saisie','absorb':'Absorption'}


def sources():
    files=[PASS/p for p in EVIDENCE]+[INPUT,TIDE/'readback.json',PASS.parent/'tide/audio/audit.json']
    files.extend(visual_files())
    files.extend(GAME/file for file in ('battle-ground.js','battle-audio.js','battle-walk.js','battle-fx.js','battle.js','rig-panels.js'))
    return {f.relative_to(ROOT).as_posix():digest(f) for f in files if f.is_file()}


def records(file,draft=False):
    path=PASS/file
    if draft and not path.exists():
        return {}
    doc=data(path)
    if not draft:
        assert not doc.get('errors'),(file,doc.get('errors'))
    return doc


def walks(catalog,draft):
    report=records('walk/report.json',draft)
    qa=records('walk/qa.json',draft)
    tested=unique(qa.get('checks',[]))
    arena=set(qa.get('arena',[]))
    sources_by_stem=unique(report.get('data',[]),'stem')
    by_actor=unique(catalog['fighters'])
    assert len(by_actor)==10
    stride=report.get('stride',{})
    atlas={}
    if not draft:
        js=(GAME/'battle-walk.js').read_text(encoding='utf-8')
        atlas=json.loads(re.search(r'const atlas=(\{.*?\n  \});',js,re.S)[1])
        lengths=dict(re.findall(r'(vb_\w+):(\d+)',re.search(r'const stride=(\{.*?\n  \});',js,re.S)[1]))
        assert {k:int(v) for k,v in lengths.items()}==stride
    outfits,boards,seen_ids,seen_stems,seen_files=[],[],set(),set(),set()
    for agent in by_actor.values():
        actor=agent['id']
        assert len(agent['costumes'])==8
        for c in agent['costumes']:
            uid=c['id']
            family=uid.removeprefix(actor+'_')
            assert family in FAMILIES and uid not in seen_ids
            seen_ids.add(uid)
            stems=[actor,actor+'_between'] if family=='service' else [uid]
            available=0
            mapping=[actor]
            for i,stem in enumerate(stems):
                seen_stems.add(stem)
                row=sources_by_stem.get(stem)
                core=[agent['name'],c['name'],'Intermédiaire' if i else 'Principale']
                if not row:
                    boards.append([*core,'En attente',0,'','','','','',stem,uid,'','','',''])
                    continue
                assert (row['fighter'],row['id'],row['sprite'])==(actor,uid,c['sprite'])
                assert row['between']==bool(i) and row['originalSha']==digest(CQC/c['sprite'])
                path=row['path']
                assert path=='originals/veilbreak/assets/walk/'+stem+'.png'
                file=CQC/path
                assert file.stat().st_size==row['bytes'] and digest(file)==row['sha256']
                assert row['sha256'] not in seen_files,stem
                seen_files.add(row['sha256'])
                info=row['sheet']
                with Image.open(file) as im:
                    assert im.size==(info['W'],info['H']) and 'A' in im.getbands(),stem
                    im.verify()
                assert info['clear']>=.25
                assert len(info['parts'])==len(row['cells'])==4,stem
                sizes,centres,rectangles=[],[],[]
                for part,geometry in zip(info['parts'],row['cells']):
                    x,y,w,h,centre,ratio=geometry
                    assert [x,y,w,h]==part['bounds'] and 0<=x<x+w<=info['W'] and 0<=y<y+h<=info['H'],stem
                    assert part['edge']<=4 and part['center']==centre and part['other']==0 and 0<=centre<=w and ratio>0,stem
                    centres.append(centre)
                    sizes.append(ratio)
                    rectangles.append(', '.join(map(str,part['bounds'])))
                available+=1
                mapping.append([path,info['W'],info['H'],row['cells']])
                boards.append([*core,'Admise',4,f"{info['W']} × {info['H']}",row['bytes'],info['clear'],
                               min(sizes),max(sizes),stem,uid,path,row['sha256'],' / '.join(map(str,centres)),' | '.join(rectangles)])
            if not draft and available:
                assert atlas[c['sprite']]==mapping,uid
                assert uid in tested and uid in arena,('Contrôle de marche absent',uid)
                contacts=tested[uid]['contacts']
                assert len(contacts)>=4 and all(v==('near','far')[j%2] for j,v in enumerate(contacts)),uid
                assert tested[uid]['poses']==4*available and tested[uid]['stride']==stride[actor],uid
                fingerprint='/'.join(sources_by_stem[k]['sha256'] for k in stems if k in sources_by_stem)
                assert qa['hashes'][uid]==fingerprint,uid
            status='Admise' if available==len(stems) else 'Partielle' if available else 'En attente'
            outfits.append([agent['name'],c['name'],status,available,4*available,len(stems)*4,
                            stride.get(actor,''),'Oui' if uid in tested else 'Non relevé',
                            'Oui' if uid in arena else 'Non relevé',uid,actor,family,c['sprite']])
    assert len(outfits)==80 and len(boards)==90
    if not draft:
        admitted={r[9] for r in outfits if r[3]}
        assert set(sources_by_stem)<=seen_stems and set(report['pending'])==seen_stems-set(sources_by_stem)
        assert len(admitted)==report['outfits']==len(atlas) and set(tested)==admitted and arena==admitted
        assert report['files']==len(seen_files) and report['poses']==4*report['files']
    return outfits,boards


def steps(catalog):
    probe=records('steps/audit.json')
    plates=records('steps/audio/audit.json')
    assert plates['sourceSHA256']==probe['sourceSHA256']==digest(GAME/'battle-audio.js')
    assert plates['rows']==data(PASS.parent/'tide/audio/audit.json')['rows']
    assert plates['live']['panelCues']==len(plates['rows'])==12
    assert probe['actors']==10 and probe['stages']==20 and probe['distinct']==400
    assert all(probe[k]['steps'] for k in ('desktop','touch'))
    sound=(GAME/'battle-audio.js').read_text(encoding='utf-8')
    surfaces=dict(re.findall(r"\['(vb_stage_\w+)', \['(\w+)'",sound))
    by_stage=unique(probe['measures'],'stage')
    agents=unique(catalog['fighters'])
    rows=[]
    for s in catalog['stages']:
        r=by_stage[s['id']]
        assert r['contacts']==20 and r['minPeakDBFS']<=r['maxPeakDBFS']<0
        rows.append([s['act'],s['name'],SURFACES[surfaces[s['id']]],r['contacts'],r['longestMs'],
                     r['minPeakDBFS'],r['maxPeakDBFS'],agents[r['agent']]['name'],r['excerptMs']/1000,
                     r['minRmsDBFS'],r['maxRmsDBFS'],s['id'],r['agent']])
    assert sum(r[3] for r in rows)==400 and len({r[2] for r in rows})==7
    return rows


def effects(draft):
    doc=records('effects/probe.json',draft)
    if not draft:
        assert digest(GAME/'battle-fx.js')==doc['moduleSHA256']
    rows=[]
    for r in doc.get('images',[]):
        c=r['checks']
        assert c['reduced'] and c['expired'] and c['repeat']==0 and min(c['pixels'])>0
        assert len(c['pixels'])==c['silhouettes']==r['frames']
        rows.append([EFFECT_NAMES[r['family']],r['frames'],2*r['frames'],2*r['frames']/60,
                     min(c['pixels']),max(c['pixels']),c['silhouettes'],'Oui',r['family'],
                     ', '.join(r['events']),', '.join(map(str,c['pixels']))])
    if not draft:
        assert {r[8] for r in rows}==set(EFFECT_NAMES)
    return rows


def arena(catalog,draft):
    doc=records('arena/arena.json',draft)
    device=records('arena/mobile.json',draft)
    giants=records('giants/report.json',draft)
    controls=unique(giants.get('machines',[]))
    bosses=unique(catalog['bosses'])
    stages=unique(catalog['stages'])
    armour,hits,plates,layouts=[],[],[],[]
    sessions=unique(doc.get('sessions',[]))
    for uid,s in sessions.items():
        name=bosses[uid]['name']
        control=controls.get(uid,{})
        if not draft:
            assert control['pivotsVerified'] and control['reset'] and control['reducedMotion']
            assert control['plates']==control['detachments']==2
        sector=stages[s['stage']]['name']
        qa=s['qa']
        assert not s['errors'] and not qa['issues'] and qa['finished']
        assert len(qa['rounds'])==2 and s['final']['audio']==8
        for r in qa['rounds']:
            match=r['round']
            assert [g['count'] for g in r['groups']]==[0,1,2]
            base=median(r['groups'][0]['walk'])
            for g in r['groups']:
                first=g['first']
                assert sum(first['broken'])==g['count']
                flags=['Rompue' if first['broken'][0] else 'En place',
                       'Rompus' if first['broken'][1] else 'En place']
                speed=median(g['walk'])
                assert abs(speed/base-first['movement'])<1e-4
                # A blank is deliberate if no isolated move was observed in this phase.
                single=[next((p['lost'] for p in g['impacts'] if p['slot']==key and p['combo']==1),'')
                        for key in ('special','low')]
                armour.append([name,match,*flags,round(100*(first['exposure']-1)),round(100*(1-first['movement'])),
                               speed,len(g['impacts']),*single,sector,uid,g['start'],len(g['walk'])])
                for p in g['impacts']:
                    levels={'high':'Haut','mid':'Médian','low':'Bas'}
                    bonus=0 if p['level']=='low' or p['slot']=='low' else round(100*(p['exposure']-1))
                    hits.append([name,match,p['frame'],g['count'],levels[p['level']],p['combo'],p['amount'],
                                 p['lost'],p['hp'],bonus,p['slot'],*p['wear'],uid,p['exposure']])
            assert sorted(p['index'] for p in r['panels'])==[0,1]
            for p in r['panels']:
                a,b,c=(p[k]['frame'] for k in ('release','contact','rest'))
                assert a<b<=c and p['airFrames']==b-a and p['id']==uid
                assert p['rest']['supports']==p['reduced']['supports']==2
                assert p['maxDrift']==p['reducedDrift']==0
                plates.append([name,match,'Coque' if p['index']==0 else 'Appuis',a,b,c,b-a,c-b,p['rest']['supports'],
                               p['maxDrift'],p['reducedDrift'],p['lifeAtRelease'],p['maxHealth'],p['index'],uid,control.get('detail',''),control.get('samples','')])
    for d in device.get('layouts',[]):
        guide=d['guide']
        assert d['inside'] and d['widthOverflow']==0 and len(d['fields'])==2
        assert all(f['over']==0 and f['labelFits'] and f['valueFits'] for f in d['fields'])
        assert guide['inside'] and guide['visible'] and not guide['over'] and not guide['overDialog']
        left,top,right,bottom=d['hud']
        layouts.append([d['width'],d['height'],'Portrait' if d['height']>d['width'] else 'Paysage',
                        right-left,bottom-top,d['size'],d['widthOverflow'],'Oui','Oui','Oui',
                        'Masqué' if d['p1Hidden'] else 'Visible',', '.join(map(str,d['hud']))])
    if not draft:
        assert set(sessions)==set(controls)
        for module in ('rig-panels.js','../../src/cqc-pass8-combat-engine.js'):
            assert doc['digests'][module]==digest(GAME/module),('Mesures de combat à renouveler',module)
        assert len(sessions)==3 and len(layouts)==6 and len(hits)>0 and len(plates)==12
    return armour,hits,plates,layouts


def visual_files():
    return [p for folder,pattern in (('walk','*.jpg'),('effects','*.webp'),('arena','*.jpg'),
             ('menu','*.jpg'),('giants','*.jpg'),('effects','*.jpg'),('ground','*.jpg'),('ground','*.webp'),('ground','*.png'),('steps','footsteps.mp3')) for p in sorted((PASS/folder).glob(pattern))]


def media(catalog,revision,draft):
    bosses=unique(catalog['bosses'])
    captions={'combat':'Six contacts en arène','cels':'Six familles de contacts',
              'sequence':'Détachement des plaques des trois géantes','mobile':'Effets de contact en format mobile',
              'salon':'Salon d’essayage','footsteps':'Vingt secteurs dans l’ordre du catalogue'}
    categories={'walk':'Marche','arena':'Arène','effects':'Contacts','steps':'Écoute','menu':'Salon','ground':'Ombres','giants':'Géantes'}
    rows=[]
    for p in visual_files():
        group=p.parent.name
        path=p.relative_to(ROOT).as_posix()
        url='https://github.com/darknigthmare/shadow-codec-ops/blob/'+quote(revision,safe='/')+'/'+quote(path)
        key=p.stem
        if key=='footsteps':
            size='14 s'
        else:
            with Image.open(p) as im:
                size=f'{im.width} × {im.height}'
                im.verify()
        caption=captions.get(key,key.replace('_',' ').replace('-',' · ').capitalize())
        if group=='walk':
            families=dict(zip(FAMILIES,['Service','Extraction','Après contrat','Gala','Châssis','Rétro','Dérive','Revenant']))
            caption='Tenues • '+families.get(key,key)
        elif group=='menu' and key.startswith(('geste-','marche-')):
            caption=('Marche' if key.startswith('marche') else 'Geste léger')+' • '+key.split('-')[-1]+' px'
        elif group=='ground':
            caption='Appuis au sol des dix tenues de service'
        if group=='arena' and key.startswith('vb_boss_'):
            uid,part,frame,*width=key.split('-')
            caption=bosses[uid]['name']+' • '+('Guide '+frame if part=='guide' else f'Manche {part} • {frame} / 2')
            if width:
                caption+=' • '+width[0]+' px'
        rows.append([categories[group],caption,p.name,size,'Fichier','GitHub',p.stat().st_size,digest(p),path,url])
    if not draft:
        assert {'footsteps.mp3','combat.webp','cels.webp','marche-1366.jpg','marche-390.jpg'}<={r[2] for r in rows}
    return rows


def external(c,target):
    c.hyperlink=target
    font=copy(c.font)
    font.underline='single'
    font.color=TEAL
    c.font=font


def summary(book,catalog,rows,draft):
    sh=sheet(book,MAIN,'VEILBREAK    /    Animation des agents, sons de pas et état des géantes',
             [20,15,12,16,15,19,17,17,15,16],color=GOLD)
    sheets=rows[SHEETS]
    outfits=rows[OUTFITS]
    states=Counter(r[2] for r in outfits)
    events=rows[EFFECTS]
    ground=records('ground/contacts.json',draft)
    metrics=[
        ('Tenues complètes',states['Admise'],f"Sur {len(outfits)} tenues. {states['Partielle']} partielles et {states['En attente']} en attente. Un agent possède huit tenues."),
        ('Planches admises',sum(r[3] for r in outfits),f"Sur {len(sheets)} planches prévues. Le service utilise une planche principale et une intermédiaire. Les variantes en utilisent une chacune."),
        ('Dessins de marche',sum(r[4] for r in outfits),'Quatre dessins par PNG admis. Le déplacement réel pilote la progression du cycle, en avant comme en arrière.'),
        ('Tenues vues en arène',sum(r[8]=='Oui' for r in outfits),'Le contrôle par le moteur et le passage dans le navigateur figurent séparément pour chaque tenue.'),
        ('Sons de pas mesurés',sum(r[3] for r in rows[STEPS]),'Dix agents sur vingt secteurs et sept types de sol. Deux appuis alternent au cours de chaque cycle.'),
        ('Impacts en arène',len(rows[HITS]),'Trois géantes, deux manches chacune. L’ordre de rupture de la coque et des appuis est inversé entre les manches.'),
        ('Chutes observées',len(rows[PLATES]),'Deux appuis au repos pour chaque plaque. Les douze sons de détachement et de chute conservent leurs échantillons de référence.'),
        ('Dessins de contact',sum(r[1] for r in events),f"{len(events)} familles d’effets. À 60 images par seconde, un dessin est conservé pendant deux images."),
        ('Tailles d’écran',len(rows[MOBILE]),'Les deux indicateurs et le guide sont mesurés en orientation portrait et paysage dans le navigateur.'),
        ('Fichiers liés',len(rows[MEDIA]),'Les liens locaux suivent l’organisation des dossiers du dépôt. Les liens GitHub dépendent de la publication de la révision indiquée.')]
    for i,(label,n,note) in enumerate(metrics,4):
        strip(sh,i,1,2,label,TEAL,WHITE)
        cell(sh,i,3,n,GOLD,INK,True,13,True)
        strip(sh,i,4,10,note,PAPER if i%2==0 else WHITE,INK,False)
        sh.row_dimensions[i].height=37
    strip(sh,15,1,10,'ACCÈS DIRECT    /    Les trois derniers liens ouvrent les bilans antérieurs.')
    for i,name in enumerate(TABS[1:]+PRIOR_LINKS):
        row=16+i//2
        start=1+5*(i%2)
        link(sh,row,start,start+4,name)
        sh.row_dimensions[row].height=28
    strip(sh,23,1,10,'PÉRIMÈTRE    /    Création originale VEILBREAK')
    strip(sh,24,1,10,'Cette passe conserve les 69 feuilles précédentes. Les nouveaux mouvements ne clôturent aucune demande de costume historique. Les contrôles techniques ne remplacent pas une appréciation artistique ou des essais humains.',PAPER,INK,False)
    sh.row_dimensions[24].height=45
    if ground:
        details=f"Ombres au sol    /    {ground['oneFoot']} poses sur un appui et {ground['twoFeet']} sur deux. Les mesures couvrent la garde, le geste léger et la marche. Chaque pose est vérifiée à deux hauteurs et dans les deux orientations."
        strip(sh,25,1,10,details,WHITE,INK,False)
        sh.row_dimensions[25].height=41
    strip(sh,26,1,10,'SUITE    /    Travaux encore ouverts dans le catalogue au moment du relevé')
    for i,item in enumerate(catalog['production']['openWork'],27):
        strip(sh,i,1,10,item,PAPER if i%2==0 else WHITE,INK,False)
        sh.row_dimensions[i].height=40
    sh.freeze_panes='A4'


def append(book,catalog,draft,revision):
    outfits,boards=walks(catalog,draft)
    stage_sounds=steps(catalog)
    armour,hits,plates,layouts=arena(catalog,draft)
    fx=effects(draft)
    files=media(catalog,revision,draft)
    rows={OUTFITS:outfits,SHEETS:boards,STEPS:stage_sounds,ARMOUR:armour,
          HITS:hits,PLATES:plates,EFFECTS:fx,MOBILE:layouts,MEDIA:files}
    summary(book,catalog,rows,draft)
    table(book,OUTFITS,'Une tenue de service complète utilise huit dessins. Chaque autre tenue en utilise quatre. Le cycle se mesure en pixels du monde du jeu.',
          [23,34,16,12,13,13,15,14,14,38,26,23,70],
          ['Agent','Tenue','État','PNG','Dessins','Prévus','Cycle (px)','Moteur','Arène','ID tenue','ID agent','Famille','Image de référence'],
          outfits,9,pin='C4')
    table(book,SHEETS,'Chaque ligne correspond à une planche prévue. Les proportions se rapportent aux sprites des mêmes tenues. Les colonnes groupées donnent le cadrage et les empreintes des fichiers.',
          [21,29,18,16,11,18,16,13,12,12,37,37,73,71,41,98],
          ['Agent','Tenue','Planche','État','Dessins','Format (px)','Octets','Part vide','Ratio min.','Ratio max.','Planche source','ID tenue','Chemin','SHA-256','Centres (px)','Rectangles (x, y, l, h)'],
          boards,10,pin='C4')
    table(book,STEPS,'Deux appuis par agent et par secteur. Les crêtes en dBFS sont mesurées avant le mixage. La position dans l’extrait de 14 secondes correspond au début de la paire de pas.',
          [10,38,18,14,15,15,15,23,14,15,15,40,28],
          ['Acte','Secteur','Sol','Appuis','Durée max. (ms)','Crête min.','Crête max.','Agent entendu','Début (s)','RMS min.','RMS max.','ID secteur','ID agent'],
          stage_sounds,9,pin='C4')
    table(book,ARMOUR,'État au début de chaque phase. La vitesse indiquée est la médiane en pixels du monde par image. La spéciale et le coup bas donnent les premiers dégâts isolés observés. Une case vide indique une mesure absente.',
          [26,12,15,15,14,15,16,12,13,13,37,30,14,16],
          ['Géante','Manche','Coque','Appuis','Surcroît (%)','Freinage (%)','Vitesse (px)','Impacts','Spéciale','Coup bas','Secteur','ID','Début','Mesures'],
          armour,10)
    table(book,HITS,'Un impact par ligne, dans l’ordre du combat. Les dégâts et la perte effective de points de vie peuvent différer en fin de manche. Le pourcentage indique le bonus de coque applicable avant l’impact.',
          [27,11,11,13,13,13,12,13,14,17,16,18,18,32,18],
          ['Géante','Manche','Image','Plaques perdues','Hauteur','Rang de série','Dégâts','Perte réelle','PV après','Bonus (%)','Geste','Usure coque','Usure appuis','ID','Exposition brute'],
          hits,10,height=29)
    table(book,PLATES,'Départ, contact et repos correspondent au numéro de l’image dans le combat. Les deux dernières colonnes visibles mesurent la dérive au repos avec les mouvements normaux et réduits.',
          [28,11,14,11,11,11,13,14,12,13,13,16,13,11,29,47,19],
          ['Géante','Manche','Plaque','Départ','Contact','Repos','Vol (im.)','Rebonds (im.)','Appuis','Dérive (px)','Réduit (px)','PV au départ','PV max.','Index','ID','Éléments de la machine','Poses de la machine'],
          plates,11)
    table(book,EFFECTS,'Les mesures portent sur les dessins successifs de l’effet en projection à taille fixe. L’extinction confirme la disparition des pixels après le dernier dessin.',
          [26,13,13,14,17,17,18,17,17,35,72],
          ['Effet','Dessins','Images','Durée (s)','Pixels min.','Pixels max.','Silhouettes','Extinction','ID','Événements','Pixels par dessin'],
          fx,8)
    table(book,MOBILE,'Lisibilité des indicateurs de coque et d’appuis de la géante, puis du guide en pause. Dimensions et débordements horizontaux en pixels CSS.',
          [12,12,17,15,15,14,16,14,14,14,14,32],
          ['Largeur','Hauteur','Orientation','Bloc (l.)','Bloc (h.)','Corps','Débord.','Libellés','Valeurs','Guide','Bloc J1','Rectangle du bloc'],
          layouts,11)
    sh=table(book,MEDIA,'Les liens Fichier suivent la structure du dépôt. Les liens GitHub ciblent la révision '+revision+'. La publication du classeur ne garantit pas la disponibilité de ces adresses.',
             [15,45,43,20,13,13,16,73,89,126],
             ['Rubrique','Vue','Nom','Format','Local','En ligne','Octets','SHA-256','Chemin','Adresse'],
             files,6,height=34)
    for i,r in enumerate(files,4):
        external(sh.cell(i,5),'../'+Path(r[8]).relative_to(PASS.relative_to(ROOT)).as_posix())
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
    assert check[MAIN]['C5'].value*4==check[MAIN]['C6'].value==sum(r[4] for r in rows[SHEETS])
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
    prior=data(TIDE/'readback.json')
    report=records('walk/report.json',draft)
    ground=records('ground/contacts.json',draft)
    menu=records('menu/proof.json',draft)
    arena_doc=records('arena/arena.json',draft)
    if not draft:
        production=catalog['production']
        art=production['generatedArtCounts']
        inventory=production['reconciliationBreakwater']
        assert art['walkSheets']==report['files'], 'Mettre à jour le nombre de planches dans le catalogue.'
        assert {r[11]+'.jpg' for r in rows[OUTFITS] if r[3]}<={r[2] for r in rows[MEDIA] if r[0]=='Marche'}, 'Planches comparatives à générer.'
        assert inventory['walkOutfits']==report['outfits'] and inventory['walkPoses']==report['poses']
        assert art['total']==sum(v for k,v in art.items() if k!='total')
        assert ground['walkSets']==report['outfits'] and ground['walk']==report['poses']
        assert ground['outfits']==ground['guards']==len(rows[OUTFITS]) and ground['light']==3*ground['guards']
        assert ground['guards']+ground['light']+ground['walk']==ground['oneFoot']+ground['twoFeet']
        assert ground['drawChecks']==4*(ground['oneFoot']+ground['twoFeet'])
        assert all(not d['issues'] and d['inside'] for d in menu['layouts'])
        assert all((PASS/'menu'/shot['file']).exists() for shot in menu['shots'])
        assert all(s['qa']['finished'] for s in arena_doc['sessions'])
    states=Counter(r[2] for r in rows[OUTFITS])
    return {'outfits':len(rows[OUTFITS]),'fullCycles':states['Admise'],'partialCycles':states['Partielle'],
            'pendingCycles':states['En attente'],'pendingSheets':[r[10] for r in rows[SHEETS] if r[3]=='En attente'],
            'walkOutfits':sum(r[3]>0 for r in rows[OUTFITS]),
            'walkSheets':sum(r[3] for r in rows[OUTFITS]),'walkPoses':sum(r[4] for r in rows[OUTFITS]),
            'walkEngineChecks':sum(r[7]=='Oui' for r in rows[OUTFITS]),'walkArenaChecks':sum(r[8]=='Oui' for r in rows[OUTFITS]),
            'ground':ground,'stages':len(rows[STEPS]),'surfaces':len({r[2] for r in rows[STEPS]}),
            'stepSounds':sum(r[3] for r in rows[STEPS]),'panelSounds':len(records('steps/audio/audit.json')['rows']),
            'giantSamples':sum(m['samples'] for m in records('giants/report.json',draft).get('machines',[])),
            'arenaRounds':len({(r[11],r[1]) for r in rows[ARMOUR]}),'impacts':len(rows[HITS]),
            'landings':len(rows[PLATES]),'events':sum(s['final']['audio'] for s in arena_doc.get('sessions',[])),
            'effects':len(rows[EFFECTS]),'effectCels':sum(r[1] for r in rows[EFFECTS]),
            'layouts':len(rows[MOBILE]),'menuLayouts':len(menu.get('layouts',[])),
            'mediaFiles':len(rows[MEDIA]),'externalLinks':2*len(rows[MEDIA]),
            'remainingRequests':prior['remainingRequests'],'historicalClosures':0}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--draft',action='store_true',help='Tester en mémoire sans attendre tous les reçus.')
    mode.add_argument('--write',action='store_true',help='Écrire le classeur et le reçu après relecture complète.')
    parser.add_argument('--revision',default='main',help='Branche ou révision à utiliser pour les liens GitHub.')
    args=parser.parse_args()
    if not __debug__:
        parser.error('Conserver les contrôles Python actifs.')
    if '..' in args.revision or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9./_-]*',args.revision):
        parser.error('Révision non valide.')
    assert digest(PREVIOUS)==BASE_SHA==data(TIDE/'readback.json')['sha256']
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
    print({k:v for k,v in counts.items() if k!='pendingSheets'})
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
