"""Distinguish added tracks on existing sheets from newly illustrated outfits."""

DOG=('archive__ddog','original')
P17={(uid,'nextgen') for uid in ('core__viper','core__ninja_mg2','core__jungle_evil',
                                 'core__snake','core__redblaster_mg2','core__runner_mg2')}
RESTORED=P17|{DOG}
RESERVES={(uid,'original') for uid in ('archive__skowronski_mpo','archive__fox_plus',
          'completion44__fox_trooper_mpo_44','npc53__old_snake_mpo_plus','npc53__zero_cipher_tpp')}
RAIDEN={('core__raiden',id_) for id_ in ('white-armor','commando-armor','inferno-armor','cyborg-ninja')}
UTILITY=RESERVES|RAIDEN


def utility(key,dirs,resources,keys):
    """Follow the actual selector on both faces, independently of the nominal action map."""
    assert key in UTILITY and len(dirs)==2
    original,current=('recover','reload') if key in RAIDEN else ('reload','recover')
    evidence=[]
    for d in dirs:
        assert d['nominalUtility']=='recover' and d['utilityTracks']==[current],key
        actions=d['actions']
        assert actions[original]==actions['idle'],key
        # The source identifies the active phase. Preparation and recovery
        # can use other cells from the same sheet without changing the contact.
        tile,=actions[current]
        assert tile in d['moves']['utility'],key
        assert min(keys[actions[current][0]])!=min(keys[actions['idle'][0]])
        file,digest,bounds,pose_index=d['utilitySource']
        assert digest in resources and len(bounds)==4
        if key in RAIDEN:
            assert pose_index==12
        evidence.extend([file,digest,' · '.join(map(str,bounds))])
    return evidence


def collect(key,dirs,frames,resources):
    assert key in RESTORED and len(dirs)==2
    sides=[]
    for d in dirs:
        actions=d['actions']
        assert d['eligible'] and len(actions['idle'])==1
        rest=frames[actions['idle'][0]]
        states=['guard'] if key==DOG else ['hit','ko']
        cells=[]
        for state in states:
            tile,=actions[state]
            file,digest,bounds,_=frames[tile]
            assert [file,digest]==rest[:2] and digest in resources,(key,state)
            assert bounds!=rest[2]
            cells.append(' · '.join(map(str,bounds)))
        sides.extend([rest[0],rest[1],'\n'.join(cells)])
    return sides


def add(table,options,before,files):
    rows=[]
    for o in options:
        key=o['key']
        if key not in RESTORED:
            continue
        old=before[key]
        assert old[4]=='Oui' and o['eligible'] and o['moving']
        task='Garde gauche' if key==DOG else 'Impact et K.-O.'
        rows.append([o['name'],o['ep'],o['label'],task,old[3],o['coverage'],old[1],o['total'],
                     o['total']-old[1],1 if key==DOG else 4,*files[key],*key])
    table('Poses complétées','Ces apparences avaient déjà dix gestes. Les cases retrouvées sur les planches existantes étendent leurs pistes. Chaque rectangle donne x, y, largeur et hauteur. Pour D-Dog, seule la garde gauche change.',
          ['Personnage','Épisode','Tenue','Pistes','États avant','États après','Images avant','Images après',
           'Gain distinct','Cases reliées','Source droite','SHA-256 droite','Rectangles D','Source gauche',
           'SHA-256 gauche','Rectangles G','UID','Identifiant de tenue'],
          [35,28,31,24,14,14,14,14,15,14,58,75,35,58,75,35,52,32],rows)
    rows=[]
    for o in options:
        key=o['key']
        if key not in UTILITY:
            continue
        assert o['used']==10 and o['reused']==0 and o['eligible']
        old,new=('Reprise','Recharge') if key in RAIDEN else ('Recharge','Reprise')
        assert o['access']==('À la demande' if key in RAIDEN else 'Local')
        rows.append([o['name'],o['ep'],o['label'],o['access'],9,o['used'],old+' · repos',new,
                     o['labels'][-1],o['groups'],*files[key],*key])
    table('Utilitaires','La dixième commande utilisait le repos. Les rectangles identifient le contact dans les deux sens. Les décomptes incluent aussi la préparation et la reprise, hors repos.',
          ['Personnage','Épisode','Tenue','Accès','Avant sur 10','Après sur 10','Piste avant','Piste après',
           'Groupe · dessins','Jeux de poses','Source droite','SHA-256 droite','Rectangle D',
           'Source gauche','SHA-256 gauche','Rectangle G','UID','Identifiant de tenue'],
          [35,28,31,19,14,14,24,19,18,16,58,75,35,58,75,35,52,32],rows)


def verify(tables,reference):
    def lookup(name):
        return {tuple(r[-2:]):r for r in tables[name][3]}
    ready=lookup('Poses complétées')
    poses=lookup('Poses')
    wardrobe=lookup('Tenues')
    rituals=lookup('Rituels')
    commands=lookup('Commandes')
    assert len(tables['Poses complétées'][3])==7 and ready.keys()==RESTORED
    assert sum(r[9] for r in ready.values())==25
    for key,r in ready.items():
        old=reference[key]
        current=wardrobe[key]
        assert r[4:9]==[old[3],6,old[1],current[5],current[5]-old[1]]
        assert r[4]==(5 if key==DOG else 4)
        assert 0<=r[8]<=r[9]
        assert current[8]==6 and current[11]==old[4]=='Oui'
        assert key in rituals and all(v==1 for v in (poses[key][5],poses[key][8],poses[key][9]))
        assert r[10]!=r[13] and len(r[11])==len(r[14])==64
        for col in (12,15):
            assert len(r[col].splitlines())==(1 if key==DOG else 2)
            for coords in r[col].splitlines():
                x,y,w,h=map(int,coords.split(' · '))
                assert min(x,y)>=0 and min(w,h)>0
    utility_rows=lookup('Utilitaires')
    assert len(tables['Utilitaires'][3])==9 and utility_rows.keys()==UTILITY
    for key,r in utility_rows.items():
        command=commands[key]
        assert r[4:6]==[9,10] and command[4:6]==[10,0]
        assert r[8:10]==[command[15],command[3]]
        assert all(int(side.split()[0])>=1 for side in command[15].split(' · ')[-1].split(' / '))
        assert r[10]!=r[13] and len(r[11])==len(r[14])==64
        assert key in rituals and wardrobe[key][9]==10
        assert wardrobe[key][5]==reference[key][1]
    assert all(commands[k][4:6]==[10,0] for k in rituals)
