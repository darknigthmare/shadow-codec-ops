"""Comparisons by active wardrobe descriptor and by historical P50 request."""
from collections import Counter, defaultdict
from openpyxl import load_workbook
from sources import HERE

FAMILIES={'original':'Origine','canonical':'Officielle ou adaptée','retro':'Rétro','nextgen':'Nouvelle génération',
          'cyborg':'Châssis cybernétique','survive':'Dité','metalgear':'Metal Gear','zombie':'Zombie',
          'furry':'Furry','tuxedo':'Tenue de soirée','alternate':'Autre création'}
ACCESS={'direct':'Local','archives':'Archive','differe':'À la demande'}
CONTROLS={(True,True):'Les deux menus',(True,False):'Sélecteur seul',(False,True):'Vestiaire seul'}
ARCHIVE=HERE/'../../2026-12-13/dossiers/tracking/CQC-Vestiaire-dossiers-20261213.xlsx'
# Keep the requested IDs as historical references. The actual covered outfits
# have distinct IDs so a recovered source can still coexist with each drawing.
REPLIES={
    ('archive__paz','official--swimsuit'):'official--nage-pacifique-adaptation',
    ('archive__paz','official--zeke-pilot'):'official--pilote-zeke-adaptation',
    ('archive__raiden_vr','official--x-raiden-substance'):'official--x-raiden-vr-adaptation',
}
ADDITIONS={(uid,variant) for (uid,_),variant in REPLIES.items()}
ARSENAL=('core__raiden','mgr_r00_standard')
PROGRESS=['Axe','Groupe','Avant','Ajout','Actuel','Total','Taux','Reste','Poses 6/6','Poses partielles',
          'Repos seul','Pièces seules','Gestes du corps','Mouvements de pièces seuls','Commandes 10/10',
          'Reflets','Profils','Séries dédiées']


def attach(options,families,before):
    mapping={(uid,id_):(family,kind,oc,menu,dialog) for uid,id_,family,kind,oc,menu,dialog in families}
    assert len(mapping)==len(options)==len(families)
    assert mapping.keys()==before.keys()
    for o in options:
        family,kind,oc,menu,dialog=mapping[o['key']]
        if o['id']=='original':
            family='original'
        elif not family:
            assert o['id']=='nextgen'
            family='nextgen'
        assert family in FAMILIES
        typ={'original':'Origine','canonical':'OF'}.get(family,'OC')
        if oc is not None:
            assert (typ=='OC')==oc,o['key']
        # All 26 pure assemblies receive movement signals at e89aadf2.
        old=before[o['key']]
        was=old[4]=='Oui' or old[0]=='Pièces'
        body=o['eligible'] and all(v and min(v)>=2 for v in o['counts'].values())
        assert body==o['eligible'],o['key']
        moving=body or o['articulated']
        assert not was or moving,o['key']
        o.update(family=FAMILIES[family],typ=typ,menu=CONTROLS[menu,dialog],access=ACCESS[o['kind']],
                 was=was,moving=moving,body=body)
    assert sum(o['was'] for o in options)==1565


def summarize(items):
    total=len(items)
    old=sum(o['was'] for o in items)
    now=sum(o['moving'] for o in items)
    ready=sum(o['coverage']==6 for o in items)
    static=sum(o['medium']=='Repos seul' for o in items)
    parts=sum(o['medium']=='Pièces' for o in items)
    body=sum(o['body'] for o in items)
    return [old,now-old,now,total,round(now/total,10),total-now,ready,total-ready-static-parts,
            static,parts,body,now-body,sum(o['used']==10 for o in items),sum(o['mirror'] for o in items),
            len({o['uid'] for o in items}),0]


def split(items,key):
    groups=defaultdict(list)
    for o in items:
        groups[o[key]].append(o)
    return groups


def priority(profile):
    # Compare actual ratios, not the rounded percentage shown in Excel.
    return (profile[7]==0,-profile[4]/profile[5],profile[7],profile[0].casefold(),profile[1],profile[-1])


def add(table,options,families,before):
    attach(options,families,before)
    rows=[['Ensemble','Tous les choix']+summarize(options)]
    for axis,key in [('Type','typ'),('Famille','family'),('Accès','access'),('Menu','menu'),
                     ('Direction','directions'),('Support','medium'),('Épisode','ep')]:
        for label,items in sorted(split(options,key).items()):
            rows.append([axis,label]+summarize(items))
    table('Avancement','Avant et actuel comptent les apparences avec dix gestes du corps ou des consignes articulées depuis e89aadf2. Chaque axe reprend tout le vestiaire. Les axes se recoupent.',
          PROGRESS,[19,44,14,13,14,14,15,14,16,16,15,15,17,23,17,14,14,16],rows)
    profiles=[]
    for uid,items in split(options,'uid').items():
        by_family=split(items,'family')
        def count(family):
            pool=by_family.get(family,[])
            return f"{sum(o['moving'] for o in pool)} / {len(pool)}" if pool else '—'
        profiles.append([items[0]['name'],items[0]['ep']]+summarize(items)[:6]+[count(f) for f in FAMILIES.values()]+[uid])
    profiles.sort(key=priority)
    order={r[-1]:i for i,r in enumerate(profiles)}
    table('Par profil','Profils incomplets par taux décroissant, puis par reste croissant. Les profils complets figurent à la fin. Cliquer sur un nom pour ouvrir les tenues. Un tiret indique une famille absente du menu.',
          ['Personnage','Épisode']+PROGRESS[2:8]+list(FAMILIES.values())+['UID'],
          [35,28,14,14,14,14,15,14]+[19]*len(FAMILIES)+[50],profiles)
    targets=[]
    for o in options:
        if o['moving']:
            continue
        if o['medium']=='Repos seul':
            task='Dessiner les six poses hors repos' if o['key'] in ADDITIONS else 'Dessiner les poses de cette tenue'
        elif o['medium']=='Pièces':
            task='Étudier les gestes articulés'
        else:
            task='Vérifier les sources de cette planche'
        targets.append([o['name'],o['ep'],o['label'],o['typ'],o['family'],o['medium'],task,o['directions'],
                        o['access'],o['menu'],o['other'],o['coverage'],o['used'],o['uid'],o['id']])
    targets.sort(key=lambda r:order[r[-2]])
    table('À animer','Tenues sans gestes, dans le même ordre que Par profil. Cliquer sur un nom pour revenir à sa progression. Les commandes et états sont comptés hors repos.',
          ['Personnage','Épisode','Tenue','Type','Famille','Support','Travail restant','Directions','Accès','Menu',
           'Hors repos','États sur 6','Commandes sur 10','UID','Identifiant de tenue'],
          [34,27,43,13,24,23,38,25,18,23,14,14,17,50,50],targets)
    dossier_tables(table,options)


def dossier_tables(table,options):
    lookup={o['key']:o for o in options}
    book=load_workbook(ARCHIVE,read_only=True,data_only=True)
    rows=list(book['Catalogue'].iter_rows(min_row=4,values_only=True))
    book.close()
    assert len(rows)==2994
    p50=[list(r) for r in rows if r[8]]
    extras=[r for r in rows if not r[8]]
    assert len(p50)==len({tuple(r[8:10]) for r in p50})==2987 and len(extras)==7
    assert {tuple(r[8:10]) for r in p50 if r[0]=='Non résolu'}==REPLIES.keys()
    details=[]
    for r in p50:
        request=tuple(r[8:10])
        original=r[0]
        if request in REPLIES:
            assert r[5]==request[0] and r[6] is None
            r[0],r[4],r[6]='Adaptation','Versus',REPLIES[request]
        key=tuple(r[5:7])
        if request==ARSENAL:
            assert key==ARSENAL and key not in lookup and r[4]=='Arsenal'
            name,support,gestures='Corps standard · R-00','Arsenal · RAY','—'
        else:
            assert r[4] in ('Versus','Versus et Core')
            choice=lookup[key]
            name,support=choice['label'],choice['medium']
            gestures='Oui' if choice['moving'] else 'Non'
        details.append([r[2],r[3],r[1],original,r[0],r[4],name,support,gestures,*request,*key])
    assert len({tuple(r[5:7]) for r in p50+extras})==len(rows)
    details.sort(key=lambda r:0 if r[3]=='Non résolu' else 1 if r[5]=='Arsenal' else 2)
    def summarize_requests(group,items):
        equipped=[lookup[tuple(r[5:7])] for r in items if tuple(r[5:7]) in lookup]
        unresolved=sum(r[0]=='Non résolu' for r in items)
        arsenal=sum(r[4]=='Arsenal' for r in items)
        assert len(equipped)+unresolved+arsenal==len(items)
        moving=sum(o['moving'] for o in equipped)
        return [group,len(items),len(equipped),arsenal,unresolved,moving,len(equipped)-moving,
                round(moving/len(equipped),10) if equipped else None,round((len(equipped)+arsenal)/len(items),10)]
    oc=[r for r in p50 if r[1]=='OC']
    of=[r for r in p50 if r[1]=='OF']
    assert (len(oc),len(of))==(2603,384)
    grouped=[summarize_requests(label,group) for label,group in [('P50 complet',p50),('P50 · OC',oc),('P50 · OF',of),
             ('Ajout hors P50 · XOF 1984',extras)]]
    for fam in sorted({r[9] for r in oc}):
        name='Rétro · ID retro-msx' if fam=='retro-msx' else FAMILIES[fam]
        grouped.append(summarize_requests('OC · '+name,[r for r in oc if r[9]==fam]))
    for status in sorted({r[0] for r in of}):
        grouped.append(summarize_requests('OF · '+status,[r for r in of if r[0]==status]))
    table('Demandes P50','La couverture inclut Arsenal, les adaptations et les tenues d’origine. Le taux de gestes porte sur les seuls choix de Versus. Le détail figure dans Catalogue P50.',
          ['Périmètre','Demandes','Dans Versus','Arsenal seul','Sans pose','Avec gestes','Sans gestes','Taux de gestes','Couverture'],
          [36,16,17,17,17,17,17,19,18],grouped,1)
    table('Catalogue P50','Les trois adaptations de la révision 2c1d2022 apparaissent en tête, suivies du corps R-00 propre à Arsenal. Cliquer sur un personnage de Versus pour ouvrir la tenue associée. La colonne D reprend le suivi du 13 décembre.',
          ['Personnage','Demande du catalogue','Type','État du 13/12','État actuel','Mode','Tenue associée','Support','Gestes Versus',
           'UID P50','ID P50','UID en jeu','ID en jeu'],
          [35,46,12,23,23,24,48,25,15,49,49,49,49],details)


def verify(tables,options_count):
    summary=tables['Avancement'][3]
    total=summary[0]
    assert total[2]==1565 and total[5]==options_count
    for r in summary:
        assert r[2]+r[3]==r[4]==r[5]-r[7]==r[12]+r[13]
        assert sum(r[8:12])==r[5] and min(r[8:12])>=0
        assert r[6]==round(r[4]/r[5],10)
    for axis in {r[0] for r in summary}:
        group=[r for r in summary if r[0]==axis]
        for i in (*range(2,6),*range(7,16),17):
            assert sum(r[i] for r in group)==total[i],(axis,i)
    profiles=tables['Par profil'][3]
    assert len(profiles)==382 and sum(r[7] for r in profiles)==total[7]
    assert profiles==sorted(profiles,key=priority)
    pending=tables['À animer'][3]
    assert [r[-2] for r in pending]==[p[-1] for p in profiles for _ in range(p[7])]
    missing={tuple(r[-2:]) for r in pending}
    all_keys={tuple(r[-2:]) for r in tables['Tenues'][3]}
    body={tuple(r[-2:]) for r in tables['Rituels'][3]}
    moving={tuple(r[-2:]) for r in tables['Pièces'][3] if r[4]=='Oui'}
    assert missing==all_keys-(body|moving) and len(missing)==total[7]
    requests=tables['Catalogue P50'][3]
    assert len(requests)==len({tuple(r[9:11]) for r in requests})==len({tuple(r[-2:]) for r in requests})==2987
    assert {tuple(r[9:11]):r[-1] for r in requests if r[3]!=r[4]}==REPLIES
    assert {tuple(r[-2:]) for r in requests[:3]}==ADDITIONS
    assert ADDITIONS & missing=={('archive__raiden_vr','official--x-raiden-vr-adaptation')}
    for r in requests[:3]:
        assert r[3:6]==['Non résolu','Adaptation','Versus']
        assert r[7:9]==(['Poses multiples','Oui'] if r[-2]=='archive__paz' else ['Repos seul','Non'])
    assert tuple(requests[3][-2:])==ARSENAL and requests[3][5]=='Arsenal'
    totals=tables['Demandes P50'][3]
    for row in totals:
        _,asked,versus,arsenal,unresolved,animated,static,rate,covered=row
        assert asked==versus+arsenal and unresolved==0 and covered==1
        assert animated+static==versus and rate==round(animated/versus,10)
    for row,kind in zip(totals,(None,'OC','OF')):
        subset=[r for r in requests if kind is None or r[2]==kind]
        counts=Counter(r[8] for r in subset)
        assert row[1:7]==[len(subset),len(subset)-counts['—'],counts['—'],0,counts['Oui'],counts['Non']]
