"""Étendre le suivi cumulatif VEILBREAK aux poses par tenue et aux dégâts visibles des machines."""
import argparse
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
TIDE = OUT.parent
ENCORE = TIDE.parent / 'encore'
ROOT = TIDE.parents[3]
CQC = ROOT / 'public/cqc'
GAME = CQC / 'originals/veilbreak'
INPUT = CQC / 'data/veilbreak-content.json'
PREVIOUS = ENCORE / 'tracking/CQC-Veilbreak-victoires-20261212.xlsx'
BASE_SHA = '801e25e04ab6e33cc8f37f787017a137612b588397cc68513fe1bf7562eed827'
PRIOR = 64
OUTPUT = OUT / 'CQC-Veilbreak-mouvements-20261212.xlsx'
TABS = ['Bilan des mouvements', 'Gestes par tenue', 'Phases par tenue', 'Dégâts des machines', 'Pièces des géantes']
MAIN, OUTFITS, PHASES, WORKS, GIANTS = TABS
PREVIOUS_LINKS = ['Bilan des victoires', 'Poses du geste léger', 'Suivi des mécanismes', 'Tenues à examiner']
SOURCES = ['poses/report.json', 'small/contact.json', 'works/probe.json', 'giants/report.json', 'audio/audit.json']
# Reprendre la charte du suivi précédent sans relancer ses sondes.
prior = runpy.run_path(str(ENCORE / 'tracking/build.py'))
sheet, strip, link, table, data, digest, cell = (
    prior[k] for k in ('sheet', 'strip', 'link', 'table', 'data', 'digest', 'cell'))
GOLD, PAPER, INK, WHITE, TEAL, WARN = (prior[k] for k in ('GOLD', 'PAPER', 'INK', 'WHITE', 'TEAL', 'WARN'))
DETAILS = prior['DETAILS']
RIGS = prior['field']['style']['RIGS']


def sources():
    paths = [TIDE / p for p in SOURCES] + [INPUT, ENCORE/'poses/report.json', ENCORE/'tracking/readback.json']
    paths.extend(GAME / p for p in ('battle.js', 'battle-machines.js', 'battle-audio.js', 'battle-poses.js', 'battle-outfit-poses.js',
                                    'small-machines.js', 'industrial-machines.js', 'transit-machines.js'))
    for stem, _ in RIGS.values():
        paths.extend(GAME.glob(stem+'*.js'))
    return {p.relative_to(ROOT).as_posix():digest(p) for p in paths if p.is_file()}


def receipt(key, draft):
    path=TIDE/SOURCES[key]
    if draft and not path.is_file():
        return {}
    doc=data(path)
    if not draft:
        assert doc and not doc.get('errors'),(path,doc.get('errors'))
    return doc


def unique(entries, key='id'):
    lookup={r[key]:r for r in entries}
    assert len(lookup)==len(entries),('Identifiant en double',key)
    return lookup


def compact(record):
    return json.dumps(record,ensure_ascii=False,sort_keys=True,separators=(',',':'))


def pose_inventory(catalog,draft):
    agents=catalog['fighters']
    assert len(agents)==10 and all(len(f['costumes'])==8 for f in agents)
    all_ids={c['id'] for f in agents for c in f['costumes']}
    service_ids={f['id']+'_service' for f in agents}
    targets=all_ids-service_ids
    assert len(all_ids)==80 and len(targets)==70
    # The earlier proof uses actor IDs. This pass uses costume IDs.
    old=data(ENCORE/'poses/report.json')
    assert not old['errors'] and old['admitted']==10 and old['poses']==30
    service={r['id']+'_service':r for r in old['data']}
    assert set(service)==service_ids
    report=receipt(0,draft)
    admitted=unique(report.get('data',[]))
    checked=unique(report.get('checks',[]))
    arena=set(report.get('arena',[]))
    attempts=defaultdict(list)
    for rejected in report.get('rejected',[]):
        assert rejected['id'] in targets and rejected.get('reason')
        attempts[rejected['id']].append(rejected)
    pending=set(report.get('pending',[]))
    assert set(admitted)|pending|set(checked)|arena <= targets
    if not draft:
        assert report['outfits']==70 and len(admitted)==report['admitted'] and report['poses']==3*len(admitted)
        assert set(checked)==set(admitted) and arena<=set(admitted)
        # Compare with the JSON literal actually loaded by the game. Do not
        # execute the JavaScript to inspect its data.
        script=(GAME/'battle-outfit-poses.js').read_text(encoding='utf-8')
        match=re.search(r'globalThis[.]VeilbreakOutfitPoses\s*=\s*Object[.]freeze\((\{.*\})\);',script,re.S)
        assert match,'Table de poses introuvable'
        atlas=json.loads(match.group(1))
        assert atlas=={r['sprite']:{'id':r['fighter'],'path':r['path'],'geometry':r['geometry']}
                       for r in admitted.values()}
        assert not (set(admitted)&pending) and set(admitted)|pending|set(attempts)==targets
    seen=set()
    outfits,phases=[],[]
    for agent in agents:
        actor=agent['id']
        move=agent['combat']['moves']['light']
        for number,costume in enumerate(agent['costumes'],1):
            uid=costume['id']
            origin=uid in service_ids
            record=service.get(uid) if origin else admitted.get(uid)
            rendered=actor in old['arena'] if origin else uid in arena
            review=attempts.get(uid,[])
            state='Service antérieur' if origin else 'Admise' if record else 'Refusée' if review else 'En attente'
            testing='Oui' if rendered else 'Non relevé' if record else ''
            size=path=sha=''
            parts,spans=[None]*3,['']*3
            if record:
                path,sha=record['path'],record['sha256']
                if origin:
                    assert path=='originals/veilbreak/assets/poses/'+actor+'.png'
                else:
                    assert record['fighter']==actor and record['sprite']==costume['sprite'],uid
                    assert path=='originals/veilbreak/assets/outfit-poses/'+uid+'.png',uid
                    assert record['originalSha']==digest(CQC/costume['sprite']),uid
                    assert costume['mechanicalChange'] is False,uid
                    if uid in checked:
                        spans=checked[uid]['spans']
                        assert len(spans)==3 and min(spans)>0 and max(spans)-min(spans)<=6.01,uid
                        assert checked[uid]['frames']==sum(move[k] for k in ('startup','active','recovery')),uid
                assert (CQC/path).stat().st_size==record['bytes'] and digest(CQC/path)==sha,uid
                assert sha not in seen,(uid,'planche réutilisée')
                seen.add(sha)
                info=record['sheet']
                with Image.open(CQC/path) as image:
                    assert image.size==(info['W'],info['H']) and 'A' in image.getbands(),uid
                    image.verify()
                size=f"{info['W']} × {info['H']}"
                parts=info['parts']
                assert len(parts)==3,uid
            outfits.append([agent['name'],number,costume['name'],move['name'],state,3 if record else 0,
                            testing,size,len(review),uid,actor,path,sha,costume['sprite'],
                            compact(review) if review else ''])
            if origin:
                continue
            for i,(label,part) in enumerate(zip(('Préparation','Action','Reprise'),parts)):
                metrics=['']*6
                if part:
                    x,y,w,h=part['bounds']
                    assert 0<=x<x+w<=info['W'] and 0<=y<y+h<=info['H'],uid
                    assert x<=part['center']<=x+w and part['spacing']>0,uid
                    geom=record['geometry']
                    assert geom[:2]==[info['W'],info['H']] and len(geom[3])==3,uid
                    left,top,width,height,center,scale=geom[3][i]
                    assert [left,top,width,height]==part['bounds'] and part['other']==0,uid
                    assert abs(center-(sum(part['feet'])/2-x))<.01 and 0<scale<2,uid
                    metrics=[f'{w} × {h}',center,part['spacing'],spans[i],
                             ', '.join(map(str,part['bounds'])),part['other']]
                phases.append([agent['name'],costume['name'],label,state,*metrics[:4],testing,
                               uid,*metrics[4:],path,sha])
    assert len(outfits)==80 and len(phases)==210 and len(seen)==10+len(admitted)
    return outfits,phases


def metric(value):
    if value is None:
        return ''
    if isinstance(value,bool):
        return 'Oui' if value else 'Non'
    if isinstance(value,(list,dict)):
        return len(value)
    return value


def machine_records(catalog,draft):
    actors={f['id']:f for k in ('bosses','enemies') for f in catalog[k] if f['visual']['kind']=='machine'}
    sector={s['id']:s['name'] for s in catalog['stages']}
    assert set(actors)==set(DETAILS)|set(RIGS) and len(actors)==19
    small=receipt(1,draft)
    works=receipt(2,draft)
    large=receipt(3,draft)
    audio=receipt(4,draft)
    if audio:
        assert audio['sourceSHA256']==digest(GAME/'battle-audio.js')
        assert len({r['sha256'] for r in audio['rows']})==len(audio['rows'])==12
        assert {(r['id'],r['index'],r['event']) for r in audio['rows']}=={
            (uid,index,event) for uid in RIGS for index in (0,1) for event in ('release','land')}
        assert all(r['peakDBFS']<0 and 0<r['durationMs']<=250 for r in audio['rows'])
    other=unique(works.get('images',[]))
    giants=unique(large.get('machines',[]))
    groups={'small':'Adversaire','industrial':'Industrie','transit':'Transport'}
    if not draft:
        assert set(small)=={uid for uid,(group,_) in DETAILS.items() if group=='small'}
        assert set(other)==set(DETAILS)-set(small) and set(giants)==set(RIGS)
        assert works['driverSHA256']==digest(GAME/'battle-machines.js')
        for k in ('industrial','transit'):
            assert works['modules'][k]==digest(GAME/(k+'-machines.js'))
    machines=[]
    for uid,(family,_) in DETAILS.items():
        actor=actors[uid]
        entry=small.get(uid) if family=='small' else other.get(uid)
        source=digest(CQC/actor['sprite'])
        samples=pieces=detached=reduced=reset=stationary=outside=detail=''
        state='En attente'
        if entry:
            if family=='small':
                if not draft:
                    assert entry['source']==source and entry['renderer']==digest(GAME/'small-machines.js'),uid
                samples=metric(entry.get('samples'))
                pieces=metric(entry.get('guard'))
                detached=metric(entry.get('released'))
                stationary=metric(entry.get('stationaryDrift'))
                outside=metric(entry.get('outsideCanvasOrBelowFloor'))
                reduced=metric(entry.get('reducedMotionDrift'))
                reset=metric(entry.get('resetDrift'))
                checks=[stationary,outside,reduced,reset,entry.get('adapterDrift',0)]
                state='Écarts nuls' if detached=='Oui' and all(n==0 for n in checks) else 'À examiner'
                detail='Contrôle de la protection et des états de repos.'
            else:
                checks=entry['checks']
                if not draft:
                    assert entry['family']==family and entry['spriteSHA256']==source,uid
                pieces=f"{entry['parts']} protections"
                samples=checks['koFrames']
                first=checks['firstRelease']
                released=sum(n>0 for n in first)
                detached=f"{released} / {entry['parts']}"
                reduced=checks['reducedDrift']
                reset=checks['resetDrift']
                stationary=checks['restDrift']
                outside=checks['floorSpill']+checks['marginSpill']
                stable=all(n==0 for n in [reduced,reset,stationary,outside,checks['repeatDrift']])
                pivots=checks['maxPinError']<.001 and checks['maxScaleError']<.001
                state='Écarts nuls' if stable and pivots and released==entry['parts'] else 'À examiner'
                detail='Premiers détachements aux images '+' et '.join(map(str,first))+'.'
        machines.append([actor['name'],groups[family],sector[actor['stage_id']],samples,pieces,detached,
                         reduced,reset,state,uid,stationary,outside,detail,SOURCES[1 if family=='small' else 2],
                         source,compact(entry) if entry else ''])
    bosses=[]
    for uid in RIGS:
        actor=actors[uid]
        r=giants.get(uid,{})
        if r:
            assert r['samples']>0 and 0<=r['detachments']<=r['plates'],uid
            assert all(isinstance(r[k],bool) for k in ('reducedMotion','reset','pivotsVerified')),uid
        cues=[cue for cue in audio.get('rows',[]) if cue['id']==uid]
        clips=' / '.join(str(c['durationMs']) for c in sorted(cues,key=lambda v:v['startMs']))
        peak=max((cue['peakDBFS'] for cue in cues),default='')
        bosses.append([actor['name'],sector[actor['stage_id']],r.get('samples',''),r.get('plates',''),
                       r.get('detachments',''),metric(r.get('pivotsVerified')),metric(r.get('reducedMotion')),
                       metric(r.get('reset')),r.get('detail',''),len(cues),compact(r) if r else '',
                       uid,clips,peak])
    assert len(machines)==16 and len(bosses)==3
    return machines,bosses


def overview(sh,rows,catalog):
    outfits,phases,machines,giants=(rows[k] for k in (OUTFITS,PHASES,WORKS,GIANTS))
    counts=Counter(r[4] for r in outfits)
    drawn=sum(bool(r[13]) for r in phases)
    tested=sum(r[6]=='Oui' and r[4]=='Admise' for r in outfits)
    attempts=sum(r[8] for r in outfits)
    removed=sum(r[4] or 0 for r in giants)
    planned=sum(r[3] or 0 for r in giants)
    lines=[
        ('Tenues suivies',len(outfits),'Dix agents ont chacun une tenue de service et sept variantes. La fiche de chaque tenue indique le geste contrôlé.'),
        ('Planches antérieures',counts['Service antérieur'],'Les trente dessins des tenues de service ont déjà été recensés dans la passe précédente.'),
        ('Nouvelles planches',counts['Admise'],f'{drawn} dessins admis pour les variantes. Les trois temps concernés sont la préparation, l’action et la reprise du geste léger.'),
        ('Essais en arène',tested,'Variantes observées dans le jeu. Le contrôle des silhouettes et des appuis est indiqué dans la feuille des phases.'),
        ('Tenues en attente',counts['En attente'],'Variantes sans planche admise ni rejet de silhouette répertorié dans le reçu.'),
        ('Tenues refusées',counts['Refusée'],f'{attempts} refus de fichiers consignés au contrôle des images. Une planche admise après reprise ne compte plus comme refusée.'),
        ('Machines suivies',sum(bool(r[15]) for r in machines),'Huit adversaires et huit boss. Les colonnes techniques donnent les relevés des composants visibles.'),
        ('Pièces des géantes',f'{removed} / {planned}','Nombre de détachements observés sur le nombre de pièces prévues pour les trois géantes.'),
        ('Bruitages des plaques',sum(r[9] for r in giants),'Deux repères par plaque, au détachement puis au contact avec le sol. Les sons ont été mesurés dans Chromium.'),
        ('Demandes CQC',2154,'La liste historique ne change pas. Une nouvelle pose de VEILBREAK ne clôture aucune demande de costume CQC.'),
    ]
    for row,(label,value,note) in enumerate(lines,4):
        bg=PAPER if row%2==0 else WHITE
        strip(sh,row,1,2,label,bg,INK)
        cell(sh,row,3,value,bg,TEAL,bold=True,center=True,size=12)
        strip(sh,row,4,10,note,bg,INK,bold=False)
        sh.row_dimensions[row].height=37
    strip(sh,14,1,10,'Accès direct aux feuilles',fg=GOLD)
    for i,tab in enumerate(TABS[1:]+PREVIOUS_LINKS):
        row,col=15+i//2,1+5*(i%2)
        link(sh,row,col,col+4,tab)
        sh.row_dimensions[row].height=29
    strip(sh,20,1,10,'Périmètre et travaux ouverts',fg=GOLD)
    notes=['Les 64 feuilles historiques sont conservées. Les mesures de la présente passe se limitent aux poses, pièces et états contrôlés.',
           'Une planche de trois dessins couvre le geste léger d’une seule tenue. Les déplacements et les autres gestes demandent leurs propres contrôles.']
    notes.extend(catalog['production'].get('openWork',[]))
    for row,text in enumerate(notes,21):
        strip(sh,row,1,10,text,WARN if row==21 else PAPER if row%2==0 else WHITE,INK,bold=False)
        sh.row_dimensions[row].height=34


def append(book,catalog,draft):
    outfits,phases=pose_inventory(catalog,draft)
    machines,giants=machine_records(catalog,draft)
    rows={OUTFITS:outfits,PHASES:phases,WORKS:machines,GIANTS:giants}
    main=sheet(book,MAIN,'VEILBREAK · Gestes dans les tenues alternatives, pièces mobiles et contrôle des dégâts visibles.',
               [18,18,16,15,15,15,15,15,15,15],color=GOLD)
    overview(main,rows,catalog)
    table(book,OUTFITS,'Une ligne par tenue. Les planches de service proviennent du relevé précédent. Les refus recensent les fichiers écartés au contrôle des images, y compris les tentatives ensuite corrigées. Déplier J à O pour les sources.',
          [23,10,26,29,22,11,15,17,11,40,30,65,68,65,76],
          ['Agent','Choix','Tenue','Geste léger','Planche','Poses','Arène','Pixels','Refus','Identifiant tenue','Identifiant agent','Planche dans public/cqc','SHA-256','Pose de référence','Détail des rejets'],
          outfits,9,47)
    sh=table(book,PHASES,'Trois lignes par tenue alternative. Le centre des appuis est mesuré depuis le bord gauche du cadre. L’écart relatif est rapporté à la hauteur. L’écart affiché est mesuré sur un personnage de 230 pixels. Déplier J à N pour les sources.',
             [22,24,17,16,17,14,16,16,17,40,24,16,66,68],
             ['Agent','Tenue','Phase','Planche','Pixels','Centre X','Écart relatif','Écart affiché','Arène','Identifiant tenue','Cadre x, y, l, h','Pixels voisins','Planche dans public/cqc','SHA-256'],
             phases,9,44)
    for c in sh['F'][3:]:
        c.number_format='0.00'
    for c in sh['G'][3:]:
        c.number_format='0.0%'
    for c in sh['H'][3:]:
        c.number_format='0.0'
    table(book,WORKS,'Les mesures concernent les protections et les pièces de chaque machine. Les valeurs vides signalent les mesures non fournies. Déplier J à P pour les identifiants, les mesures complémentaires et les sources.',
          [25,16,30,12,24,14,16,15,22,37,18,19,56,30,68,76],
          ['Machine','Famille','Secteur','Poses','Éléments','Libération','Écart réduit','Écart au retour','Contrôle',
           'Identifiant','Repos','Sortie du cadre','Détail','Relevé dans tide','SHA-256 du sprite','Mesures complètes'],
          machines,9,53)
    sh=table(book,GIANTS,'La colonne Sons recense les bruitages distincts de décrochage et de contact. Déplier K à N pour le relevé visuel, les identifiants, les durées des deux sons par plaque et la crête maximale au volume de référence.',
             [24,26,12,12,16,12,15,14,42,10,78,38,30,17],
             ['Géante','Secteur','Poses','Pièces prévues','Détachements','Pivots','Mouvement réduit','Remise à zéro','Observation','Sons','Relevé complet','Identifiant','Durées audio (ms)','Crête (dBFS)'],
             giants,10,97)
    for c in sh['N'][3:]:
        c.number_format='0.00'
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


def verify(stream,names,rows):
    check=openpyxl.load_workbook(stream)
    assert check.sheetnames==names+TABS and check.active.title==MAIN and check.views[0].firstSheet==PRIOR
    links=[c.hyperlink.location for row in check[MAIN] for c in row if c.hyperlink]
    assert set(links)=={f"'{s}'!A1" for s in TABS[1:]+PREVIOUS_LINKS} and len(links)==8
    assert check['Bilan des tenues']['D12'].value==2154 and check['Tenues à examiner'].max_row==2157
    assert check['PNG des archives'].max_row==557 and check['Poses du geste léger'].max_row==33
    assert check[MAIN]['C6'].value*3==sum(bool(r[13]) for r in rows[PHASES])
    assert sum(check[MAIN]['C'+str(i)].value for i in [5,6,8,9])==80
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
    return len(links)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--draft',action='store_true',help='Tester en mémoire sans attendre tous les reçus.')
    mode.add_argument('--write',action='store_true',help='Écrire le classeur et le reçu après relecture complète.')
    args=parser.parse_args()
    if not __debug__:
        parser.error('Conserver les contrôles Python actifs.')
    assert digest(PREVIOUS)==BASE_SHA==data(ENCORE/'tracking/readback.json')['sha256']
    book=openpyxl.load_workbook(PREVIOUS)
    names=book.sheetnames[:]
    assert len(names)==PRIOR
    before=sources()
    rows=append(book,data(INPUT),args.draft)
    raw,relationships=pack(book)
    count=verify(raw,names,rows)
    if not args.draft:
        assert sources()==before, 'Une source a changé pendant la relecture. Relancer le script.'
    states=Counter(r[4] for r in rows[OUTFITS])
    counts={'outfits':len(rows[OUTFITS]),'oldSheets':states['Service antérieur'],
            'newSheetsAdmitted':states['Admise'],'newPoses':sum(bool(r[13]) for r in rows[PHASES]),
            'outfitArenaChecks':sum(r[6]=='Oui' and r[4]=='Admise' for r in rows[OUTFITS]),
            'pending':states['En attente'],'rejected':states['Refusée'],
            'rejectedAttempts':sum(r[8] for r in rows[OUTFITS]),
            'machineReports':sum(bool(r[15]) for r in rows[WORKS]),
            'machineSamples':sum(r[3] or 0 for r in rows[WORKS]),
            'giantReports':sum(bool(r[10]) for r in rows[GIANTS]),
            'giantSamples':sum(r[2] or 0 for r in rows[GIANTS]),
            'panelSounds':sum(r[9] for r in rows[GIANTS]),
            'plates':sum(r[3] or 0 for r in rows[GIANTS]),
            'detachments':sum(r[4] or 0 for r in rows[GIANTS])}
    print(counts)
    if not args.write:
        print('Relecture en mémoire réussie.',len(book.sheetnames),'feuilles dont',PRIOR,'XML historiques intacts. Aucune écriture.')
        return
    report={'file':OUTPUT.name,'sha256':sha256(raw.getvalue()).hexdigest(),'baseSHA256':BASE_SHA,
            'catalogSHA256':digest(INPUT),'retainedXML':PRIOR,'preservedRelationships':relationships,
            'sheets':len(book.sheetnames),'active':MAIN,'links':count,'newSheets':TABS,
            'rows':{k:len(v) for k,v in rows.items()},**counts,
            'pendingOutfits':[r[9] for r in rows[OUTFITS] if r[4]=='En attente'],
            'rejectedOutfits':[r[9] for r in rows[OUTFITS] if r[4]=='Refusée'],
            'remainingRequests':2154,'historicalClosures':0,'sources':before}
    OUTPUT.write_bytes(raw.getvalue())
    assert digest(OUTPUT)==report['sha256']
    (OUT/'readback.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print('Relecture réussie.',OUTPUT.name,report['sha256'])


if __name__=='__main__':
    main()
