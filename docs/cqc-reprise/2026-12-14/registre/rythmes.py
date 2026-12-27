"""Compare the timing and contact of every six-state sheet with 7bf6c0a1."""
from collections import Counter
from hashlib import sha256
import json

import eclat

# Both directions were captured independently. The reference keeps one after
# checking equality. It includes the three poses and three durations, not just
# the nominal move or the number of images on the sheet.
BEFORE='56497837875b52f7b40fc370f30d12ae4afbe3d7c1300dff8026446e4dd05c4e'


def add(table,options,opening,early,specials,poses):
    tracks={v:k for k,v in poses.items()}
    snapshot=[]
    summary=[]
    groups={}
    for obj in options:
        if not obj['phases']:
            continue
        key=obj['key']
        previous=0
        changed=[]
        old_sets=set()
        ticks=0
        for label,prep,active,recovery,count,idle,duration,slot,uid,skin in obj['phases']:
            assert count==3 and idle=='Non' and key==(uid,skin)
            cells=[]
            for segment in (prep,active,recovery):
                pose,n=segment.rsplit(' · ',1)
                name='@'+slot if pose.endswith(' dédiée') else tracks[pose]
                cells.append([name,int(n)])
            assert len({name for name,n in cells})==3 and sum(n for name,n in cells)==duration
            ticks+=duration
            # At the merge, the opening series held the contact for all ten
            # moves. The next series already had its five special sequences
            # plus the two dedicated cuts on the twelve Éclat outfits.
            fixed=key in opening or (key in early and slot not in specials
                                      and not (key in eclat.KEYS and slot in eclat.SLOTS))
            if fixed:
                cells=[[cells[1][0],n] for _,n in cells]
                changed.append(label)
            else:
                previous+=1
            old_sets.add(frozenset(name for name,_ in cells))
            snapshot.append((key,slot,cells))
        if changed:
            groups[key]=len(old_sets)
            summary.append([obj['name'],obj['ep'],obj['label'],previous,len(changed),len(obj['phases']),
                            ticks,' · '.join(changed),len(old_sets),obj['groups'],
                            obj['typ'],obj['family'],*key])
    assert len(snapshot)==27110 and len({(key,slot) for key,slot,_ in snapshot})==len(snapshot)
    assert sha256(json.dumps(sorted(snapshot),separators=(',',':')).encode()).hexdigest()==BEFORE
    assert Counter(row[3] for row in summary)=={0:150,5:342,7:12}
    assert len({row[-2] for row in summary})==95
    assert sum(row[4] for row in summary)==3246
    table('Rythmes','Clique sur un nom pour ouvrir ses dix commandes. Les durées sont en images à 60 Hz par sens. Un même jeu de poses peut servir dans plusieurs ordres.',
          ['Personnage','Épisode','Tenue','Avant','Complétées','Maintenant','Durée des 10 commandes',
           'Commandes complétées','Jeux de poses avant','Jeux de poses après','Type','Famille','UID','Identifiant de tenue'],
          [35,28,45,13,16,16,21,76,18,18,13,28,52,55],summary)
    return groups


def remaining(table,options,moves):
    """Count distinct non-idle images per command on the weaker side."""
    rows=[]
    counts=Counter()
    for obj in options:
        if not obj['minimum']:
            continue
        counts.update(obj['minimum'])
        missing=[name for name,n in zip(moves.values(),obj['minimum'],strict=True) if n<3]
        if missing:
            rows.append([obj['name'],obj['ep'],obj['label'],obj['typ'],obj['family'],
                         10-len(missing),len(missing),' · '.join(missing),*obj['key']])
    rows.sort(key=lambda r:(r[6],r[0].casefold(),r[1],r[2]))
    assert counts=={1:1669,2:2394,3:29981,4:96}
    assert len(rows)==678 and sum(r[6] for r in rows)==4063
    table('À enrichir','Au moins trois dessins hors repos par commande et par côté. Les 26 assemblages seuls sont exclus. Clique sur un nom pour voir les dix décomptes.',
          ['Personnage','Épisode','Tenue','Type','Famille','À 3 dessins ou plus','À enrichir',
           'Commandes à un ou deux dessins','UID','Identifiant de tenue'],
          [35,28,45,13,28,18,14,76,52,55],rows)
