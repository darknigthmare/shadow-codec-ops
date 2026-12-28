"""Compare the timing and contact of every six-state sheet with 7bf6c0a1."""
from collections import Counter, defaultdict
import csv
from hashlib import sha256
import json

import eclat
from sources import HERE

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


def baseline(moves):
    """Minimum across directions in the 703 native rows of bf053264, excluding rigs."""
    raw=(HERE/'commandes-bf053264.csv').read_bytes()
    assert sha256(raw).hexdigest()=='b26b48331d8e59a15ac26787b0f3cbbb4aa2fd3396a9042c7681dc4f243d93b0'
    headers,*rows=csv.reader(raw.decode().splitlines())
    assert headers[3:]==list(moves)
    result={(uid,skin):(int(groups),list(map(int,values))) for uid,skin,groups,*values in rows}
    assert len(result)==len(rows)==703
    assert Counter(n for _,values in result.values() for n in values)=={1:1669,2:2394,3:2871,4:96}
    return result


def remaining(table,options,moves):
    """Report each improvement against the weakest side, without rounding away missing moves."""
    previous=baseline(moves)
    assert previous.keys()=={o['key'] for o in options if o['minimum'] and not o['phases']}
    pending=[]
    history=[]
    # Number of commands at the threshold before, now, and in the whole group.
    totals=defaultdict(Counter)
    for obj in options:
        current=obj['minimum']
        if not current:
            continue
        key=obj['key']
        groups,before=previous.get(key,(obj['groups'],current))
        gains=[]
        missing=[]
        for name,old,n in zip(moves.values(),before,current,strict=True):
            assert n>=old,(key,name,old,n)
            if old<3<=n:
                gains.append(name)
            if n<3:
                missing.append(name)
            for axis in (('Ensemble','Toutes les commandes'),('Type',obj['typ']),
                         ('Famille',obj['family']),('Commande',name)):
                totals[axis]['total']+=1
                totals[axis]['before']+=old>=3
                totals[axis]['now']+=n>=3
        meta=[obj['name'],obj['ep'],obj['label'],obj['typ'],obj['family']]
        ready=len(moves)-len(missing)
        if missing:
            pending.append(meta+[ready,len(missing),' · '.join(missing),*key])
        if gains or missing:
            history.append(meta+[ready-len(gains),len(gains),ready,len(missing),
                                 ' · '.join(gains) or '—',groups,obj['groups'],*key])
    assert len(history)==678 and len({row[-2] for row in history})==350
    assert sum(r[6]+r[8] for r in history)==4063
    history.sort(key=lambda r:(-r[5],r[0].casefold(),r[1],r[2]))
    pending.sort(key=lambda r:(r[6],r[0].casefold(),r[1],r[2]))
    summary=[]
    for (axis,label),values in totals.items():
        old,now,total=(values[k] for k in ('before','now','total'))
        summary.append([axis,label,old,now-old,now,total,round(now/total,10),total-now])
    assert summary[0][2:6]==[30077,sum(r[6] for r in history),34140-sum(r[6] for r in pending),34140]
    table('Par commande','Au moins trois dessins hors repos dans chaque sens. Chaque axe reprend les 34 140 commandes des 3 414 apparences dessinées. Les 26 assemblages seuls sont exclus.',
          ['Axe','Groupe','Avant','Gain','Actuel','Total','Taux','Reste'],
          [28,40,17,15,17,17,17,15],summary)
    headers=['Personnage','Épisode','Tenue','Type','Famille']
    table('Enchaînements','Les 678 tenues sous le seuil avant cette passe. Cliquer sur un nom pour ouvrir les dix commandes. Un gain compte une commande passée à trois dessins ou plus par côté depuis bf053264.',
          headers+['Avant sur 10','Gain','Actuel sur 10','Reste','Commandes passées au seuil',
                   'Jeux de poses avant','Jeux de poses après','UID','Identifiant de tenue'],
          [35,28,45,13,28,15,13,15,13,76,18,18,52,55],history)
    note=('Cliquer sur un nom pour examiner les commandes à un ou deux dessins hors repos sur au moins un côté.'
          if pending else 'Toutes les commandes des 3 414 apparences dessinées ont au moins trois dessins hors repos par côté. Voir Enchaînements pour les gains.')
    table('À enrichir',note,
          headers+['À 3 dessins ou plus','À enrichir','Commandes à un ou deux dessins','UID','Identifiant de tenue'],
          [35,28,45,13,28,18,14,76,52,55],pending)
    return {key:groups for key,(groups,_) in previous.items()}
