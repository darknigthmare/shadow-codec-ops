"""Compare the neutral cells and playable sheets for Cimes, Ascension, Crête and Front."""
from collections import defaultdict
import csv
from hashlib import sha256

from sources import HERE

FIRST={'core__meryl_mgs1':(8,11),'core__solid':(9,12),
       'core__snake_mgs2':(8,12),'core__sundowner':(6,9)}
ASCENDED={'core__snake':(44,64),'core__ocelot_mgs2':(5,8),
     'core__armstrong':(6,10),'core__vamp':(5,8)}
PRIOR=FIRST | ASCENDED
NEW={'core__raiden_mgs2':(7,12),'core__olga_mgs2':(5,9),'core__mantis':(5,9),
     'core__ocelot_mgs1':(5,9),'core__wolf':(5,9),'core__pain':(5,9)}
PREVIOUS=PRIOR | NEW
LATEST={'core__'+name:(count,2*count) for count,group in [
    (4,['viper','mistral','ocelot','ocelot_mgsv','end','volgin']),
    (5,['kaz_pw','liquid','meryl_mgs4','teliko','boss'])] for name in group}
PROFILES={uid:(total,total) for uid,(_,total) in PREVIOUS.items()} | LATEST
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
SECOND=reference('repos-d9a49547.csv','088b6ae75fe9e0e6f3ae5db6668cbf84ae8957fc6b41d6fe3319ab2eb3a35a8f',ASCENDED,51)
CURRENT=reference('repos-738f070a.csv','92f9fee29c4792d80e023f3399bc3917ed7d6e48c9e6ded88bccbe62e888b955',NEW,36)
BATCH=reference('repos-2c1d2022.csv','d092db097f636a44e1448664340868b214b4c4bf8c27c7121053b152a5a1caf3',LATEST,69)
SERIES={'cimes':HISTORY,'ascension':SECOND,'crete':CURRENT,'front':BATCH}
IDLES={key:views for group in SERIES.values() for key,views in group.items()}
SERIES_FOR={key:name for name,group in SERIES.items() for key in group}
assert len(IDLES)==sum(map(len,SERIES.values()))
CIMES=set(HISTORY)
ASCENSION=set(SECOND)
CRETE=set(CURRENT)
FRONT=set(BATCH)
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
    assert {u for u,g in groups.items() if all(o['was'] for o in g)}==PREVIOUS.keys()
    rows=[]
    for uid,(before,total) in PROFILES.items():
        items=groups[uid]
        assert len(items)==total and sum(o['was'] for o in items)==before
        for o in items:
            assert o['body'] and o['coverage']==6 and o['used']==10
            assert o['was']==(o['key'] not in FRONT)
            counts=[min(o['counts'][e]) for e in events]
            rows.append([o['name'],o['ep'],o['label'],o['family'],'Déjà animée' if o['was'] else 'Nouveaux gestes',
                         o['total'],o['coverage'],o['used'],o['groups'],*counts,o['uid'],o['id']])
    table('Profils complets','Évolution compare avec 2c1d2022. Chaque geste indique le minimum de dessins distincts selon le sens, repos compris. Cliquer sur le nom pour revenir à la progression du profil.',
          ['Personnage','Épisode','Tenue','Famille','Évolution','Dessins','États sur 6','Commandes sur 10','Jeux de poses',
           *events.values(),'UID','Identifiant de tenue'],
          [34,27,43,24,23,13,15,16,16]+[20]*len(events)+[50,48],rows)


def verify(tables):
    rows=tables['Profils complets'][3]
    family={tuple(r[-2:]):r for r in rows}
    all_rows={tuple(r[-2:]):r for r in tables['Tenues'][3]}
    rituals={tuple(r[-2:]):r for r in tables['Rituels'][3]}
    assert len(rows)==len(family)==sum(total for _,total in PROFILES.values())==289
    assert family.keys()=={k for k in all_rows if k[0] in PROFILES}
    assert {k for k,r in family.items() if r[4]=='Nouveaux gestes'}==FRONT
    complete={r[-1]:r for r in tables['Par profil'][3] if r[7]==0}
    assert complete.keys()==PROFILES.keys()
    for uid,(old,total) in PROFILES.items():
        assert complete[uid][2:8]==[old,total-old,total,total,1.0,0]
    for k,r in family.items():
        entry=all_rows[k]
        assert r[5:9]==[entry[i] for i in (5,8,9,10)]
        for text,count in zip(rituals[k][4:14],r[9:19],strict=True):
            assert count==min(int(part.rsplit(' · ',1)[1]) for part in text.split(' / '))>=2
