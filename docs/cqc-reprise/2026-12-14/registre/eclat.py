"""Track dedicated active frames separately from common states and coverage gains."""
from collections import Counter
import csv
from hashlib import sha256

import cimes
from sources import HERE

SLOTS=('light','heavy','special','specialDown','super','specialBack')
PAGES={k:i for i,k in enumerate(cimes.ORDER,31) if 444<=i<=450 or 497<=i<=501}
KEYS=set(PAGES)
assert Counter(uid for uid,_ in KEYS)=={'core__fox':7,'archive__raiden_rising_proto':5}
assert len(KEYS & cimes.PAIRED)==4
source=(HERE/'phases-d68d9c11.csv').read_bytes()
assert sha256(source).hexdigest()=='f09844ec630b40e05b5c996813e536ae13c92f51e0b01f2972d392f95727cacf'
BEFORE={(r[0],r[1]):[*r[2:5],int(r[5]),r[6],int(r[7])]
        for r in list(csv.reader(source.decode().splitlines()))[1:]}
assert len(BEFORE)==20


def evidence(key,dirs,frames,sheets,resources):
    page=sheets[key]
    file,digest=page['file'],page['sha256']
    assert file==f'assets/wardrobe-archive/techniques-{PAGES[key]}.png'
    assert digest in resources and set(page['cells'])==set(SLOTS)
    assert len(dirs)==2 and all(dirs)
    for face in dirs:
        assert set(face['techniques'])==set(SLOTS)
        special=set(face['techniques'].values())
        assert len(special)==6 and special.isdisjoint(i for cells in face['actions'].values() for i in cells)
        assert special.isdisjoint(i for cells in face['cues'].values() for i in cells)
        for slot,i in face['techniques'].items():
            cell=page['cells'][slot]
            assert frames[i]==[file,digest,[cell[k] for k in ('x','y','w','h')],None],(key,slot)
    assert dirs[0]['techniques']==dirs[1]['techniques']


def validate(key,command,face,tracks,windows):
    """Use the nominal action for state checks, distinguish the dedicated cell in the label."""
    assert command in SLOTS
    frame=face['techniques'][command]
    assert all(len(runs)==1 for runs in windows.values())
    first,active,last=(runs[0][0] for runs in windows.values())
    assert len({first,active,last})==3 and active==frame,(key,command)
    assert first in tracks and last in tracks
    if command in ('light','heavy'):
        expected=('guard','walk') if command=='light' else ('crouch','guard')
        assert (tracks[first],tracks[last])==expected,(key,command)
    tracks[frame]='guard' if command=='specialBack' else 'attack'


def add(table,options,sheets):
    summary=[]
    rows=[]
    for obj in options:
        key=obj['key']
        if key not in KEYS:
            continue
        name=[obj['name'],obj['ep'],obj['label']]
        page=sheets[key]
        assert obj['other']==12 and obj['total']==obj['rest']+12 and obj['groups']==8,key
        assert len(obj['phases'])==10
        modified=0
        for label,start,active,end,count,rest,duration,command,uid,skin in obj['phases']:
            old=BEFORE[uid,command]
            assert duration==old[5] and rest==old[4]=='Non' and count==3
            assert all(x.rsplit(' · ',1)[-1]==y.rsplit(' · ',1)[-1]
                       for x,y in zip((start,active,end),old[:3],strict=True))
            if command not in SLOTS:
                assert active==old[1],(key,command)
                if old[3]==3:
                    assert (start,end)==(old[0],old[2])
                continue
            modified+=1
            if command not in ('light','heavy'):
                assert (start,end)==(old[0],old[2])
            assert active.startswith(('Parade' if command=='specialBack' else 'Attaque')+' dédiée · ')
            cell=page['cells'][command]
            rect=' · '.join(str(cell[k]) for k in ('x','y','w','h'))
            rows.append(name+[label,*old[:3],start,active,end,old[3],count,duration,rect,command,uid,skin])
        assert modified==6
        summary.append(name+[obj['rest'],obj['total']-modified,obj['total'],modified,7,obj['groups'],5,
                             sum(r[4]==3 for r in obj['phases']),sum(r[6] for r in obj['phases']),
                             sum(r[6] for r in obj['phases'] if r[7] in SLOTS),
                             page['file'],page['sha256'],*key])
    assert len(summary)==12 and len(rows)==72 and len({r[14] for r in summary})==12
    assert sum(r[11] for r in summary)==5748 and sum(r[12] for r in summary)==3408
    assert all(r[10]==10 for r in summary) and sum(r[10]==1 for r in rows)==24
    cols=['Personnage','Épisode','Tenue']
    tail=['UID','Identifiant de tenue']
    table('Éclat','Depuis d68d9c11. Six cellules actives en plus par tenue. Les temps sont en images de simulation par sens. Voir Phases Éclat pour les commandes et les rectangles.',
          cols+['Repos','Dessins avant','Dessins après','Nouveaux dessins','Jeux de poses avant','Jeux de poses après',
                'Commandes à 3 poses avant','Commandes à 3 poses après','Durée des 10 commandes',
                'Durée des 6 commandes','Planche dédiée','SHA-256 de la planche']+tail,
          [33,23,42,11,14,14,15,15,15,19,19,18,18,60,73,48,48],summary)
    table('Phases Éclat','Chaque phase associe une pose et sa durée en images à 60 Hz. Les deux sens donnent les mêmes temps. Une case dédiée remplace la pose commune pendant la phase active.',
          cols+['Commande','Préparation avant','Phase active avant','Reprise avant','Préparation après',
                'Phase active dédiée','Reprise après','Dessins avant','Dessins après','Durée inchangée',
                'Rectangle x · y · l · h','ID de commande']+tail,
          [33,23,42,21,22,22,22,22,29,22,15,15,15,31,24,48,48],rows)
