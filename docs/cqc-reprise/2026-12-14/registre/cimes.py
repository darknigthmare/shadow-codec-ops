"""Compare the neutral cells and playable sheets for Cimes and Ascension."""
from collections import defaultdict
import csv
from hashlib import sha256

from sources import HERE

FIRST={'core__meryl_mgs1':(8,11),'core__solid':(9,12),
       'core__snake_mgs2':(8,12),'core__sundowner':(6,9)}
NEW={'core__snake':(44,64),'core__ocelot_mgs2':(5,8),
     'core__armstrong':(6,10),'core__vamp':(5,8)}
PROFILES={uid:(total,total) for uid,(_,total) in FIRST.items()} | NEW
TRACKS=('walk','guard','crouch','attack','hit','ko')


def reference(filename,expected,profiles,views):
    raw=(HERE/filename).read_bytes()
    assert sha256(raw).hexdigest()==expected
    rows=csv.reader(raw.decode().splitlines())
    assert next(rows)==['UID','Tenue','Sens','Fichier','SHA-256','x','y','Largeur','Hauteur']
    result=defaultdict(list)
    for uid,skin,side,file,digest,*rect in rows:
        pair=result[uid,skin]
        assert side==('D' if not pair else 'G') and len(pair)<2
        pair.append([file,digest,list(map(int,rect))])
    assert sum(map(len,result.values()))==views
    assert {uid for uid,_ in result}==profiles.keys()
    for uid,(before,total) in profiles.items():
        assert sum(k[0]==uid for k in result)==total-before
    return dict(result)


HISTORY=reference('repos-de58a90d.csv','b9c1d58d9c6ca7f7b05c4efed9730b686f2a0c213792883a17c4902c1a358e04',FIRST,16)
CURRENT=reference('repos-d9a49547.csv','088b6ae75fe9e0e6f3ae5db6668cbf84ae8957fc6b41d6fe3319ab2eb3a35a8f',NEW,51)
IDLES=HISTORY | CURRENT
assert len(IDLES)==len(HISTORY)+len(CURRENT)
CIMES=set(HISTORY)
ASCENSION=set(CURRENT)
PAIRED={k for k,v in IDLES.items() if len(v)==2}
PAGES={k:f'assets/wardrobe-archive/releve-actions-{i:03d}.png' for i,k in enumerate(IDLES,31)}


def evidence(key,dirs,frames,manifest,durations,resources):
    row=manifest[key]
    right,*left=IDLES[key]
    assert [row['source'],row['sourceSHA256'],row['sourceRect']]==right,key
    if left:
        assert [row['oppositeSource'],row['oppositeSHA256'],row['oppositeSourceRect']]==left[0],key
    else:
        assert not any(row.get(k) for k in ('oppositeSource','oppositeSHA256','oppositeSourceRect'))
    sheet=row['sheet']
    assert sheet['file']==PAGES[key] and sheet['sha256'] in resources
    assert set(sheet['cells'])==set(TRACKS)
    files=[]
    hashes=[]
    rectangles=[]
    for side,source in enumerate(IDLES[key]):
        face=dirs[side]
        assert face['sampled']==durations and face['eligible'],key
        idle,=face['actions']['idle']
        assert frames[idle][:3]==source and source[1] in resources,(key,side)
        files.append(source[0])
        hashes.append(source[1])
        rectangles.append(' · '.join(map(str,source[2])))
        for track in TRACKS:
            idx,=face['actions'][track]
            cell=sheet['cells'][track]
            expected=[cell[s] for s in ('x','y','w','h')]
            assert frames[idx][:3]==[sheet['file'],sheet['sha256'],expected],(key,side,track)
    return ['\n'.join(files),'\n'.join(hashes),sheet['file'],sheet['sha256'],'\n'.join(rectangles)]


def add(table,options,events):
    groups=defaultdict(list)
    for o in options:
        groups[o['uid']].append(o)
    assert {u for u,g in groups.items() if all(o['moving'] for o in g)}==PROFILES.keys()
    assert {u for u,g in groups.items() if all(o['was'] for o in g)}==FIRST.keys()
    rows=[]
    for uid,(before,total) in PROFILES.items():
        items=groups[uid]
        assert len(items)==total and sum(o['was'] for o in items)==before
        for o in items:
            assert o['body'] and o['coverage']==6 and o['used']==10
            assert o['was']==(o['key'] not in ASCENSION)
            counts=[min(o['counts'][e]) for e in events]
            rows.append([o['name'],o['ep'],o['label'],o['family'],'Déjà animée' if o['was'] else 'Nouveaux gestes',
                         o['total'],o['coverage'],o['used'],o['groups'],*counts,o['uid'],o['id']])
    table('Profils complets','Chaque tenue a dix gestes du corps. Évolution compare avec d9a49547. Les gestes indiquent le minimum de dessins distincts selon le sens, repos compris.',
          ['Personnage','Épisode','Tenue','Famille','Évolution','Dessins','États sur 6','Commandes sur 10','Jeux de poses',
           *events.values(),'UID','Identifiant de tenue'],
          [34,27,43,24,23,13,15,16,16]+[20]*len(events)+[50,48],rows)


def verify(tables):
    rows=tables['Profils complets'][3]
    family={tuple(r[-2:]):r for r in rows}
    all_rows={tuple(r[-2:]):r for r in tables['Tenues'][3]}
    rituals={tuple(r[-2:]):r for r in tables['Rituels'][3]}
    assert len(rows)==len(family)==sum(total for _,total in PROFILES.values())==134
    assert family.keys()=={k for k in all_rows if k[0] in PROFILES}
    assert {k for k,r in family.items() if r[4]=='Nouveaux gestes'}==ASCENSION
    complete={r[-1]:r for r in tables['Par profil'][3] if r[7]==0}
    assert complete.keys()==PROFILES.keys()
    for uid,(old,total) in PROFILES.items():
        assert complete[uid][2:8]==[old,total-old,total,total,1.0,0]
    for k,r in family.items():
        entry=all_rows[k]
        assert r[5:9]==[entry[i] for i in (5,8,9,10)]
        for text,count in zip(rituals[k][4:14],r[9:19],strict=True):
            assert count==min(int(part.rsplit(' · ',1)[1]) for part in text.split(' / '))>=2
