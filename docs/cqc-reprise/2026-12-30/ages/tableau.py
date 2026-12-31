"""Reconstruit le suivi des projections jouables. Requiert Python 3 et XlsxWriter."""
import json
from collections import Counter
from datetime import datetime
from pathlib import Path
import textwrap

import xlsxwriter

ROOT = Path(__file__).parent
PREVIEW = 'https://shadow-codec-ops-git-codex-cqc-a-585264-darknigthmares-projects.vercel.app/cqc/modules/costume-ages.html'
PR = 'https://github.com/darknigthmare/shadow-codec-ops/pull/47'


def load(stem):
    return json.loads((ROOT / (stem + '.json')).read_text(encoding='utf-8'))


def by_id(rows):
    assert len(rows) == len({row['uid'] for row in rows})
    return {row['uid']: row for row in rows}


actors = by_id(load('registre'))
generations = by_id(load('generations'))
versus = load('tirs')
arcade = load('gestes-arcade')
toys = load('accessoires')
fixes = load('reprises')
qa = load('controle')
fair = load('equite')
release = load('lachers')
study = load('techniques')
joints = load('appuis')
assert joints['poses'] == 9480 and not joints['anomalies']
assert study['normal']['contacts'] == study['reduit']['events'] == 6479
assert study['normal']['ticks'] == study['reduit']['ticks']
assert study['champs'] == ['nom', 'type', 'action', 'avant', 'actif', 'apres', 'pose', 'dessin', 'instants']
flight = {(r['uid'], r['tenue'], r['geste']): r for r in load('detail-lancers')}
assert len(flight) == release['gestes'] == 946
assert sum(bool(r['dessins']) for r in flight.values()) == release['accompagnements']
assert sum(r['objet'] != 'conservé' for r in flight.values()) == release['empreintes']
assert actors.keys() == generations.keys()
ages = {
    'oc-child': 'Enfance', 'oc-young': 'Jeune adulte',
    'oc-adult': 'Âge adulte', 'oc-elder': 'Âge avancé',
}
kinds = {'machine': 'Machine ou IA', 'animal': 'Animal', 'other': 'Autre'}
shapes = dict(zip(
    'glider disc ball plane bird leaf card bag moon hawk owl bee kite chute bear fox frog '
    'biplane star snowball crow mantis squid heli heart boomerang saturn sun butterfly prism '
    'seaplane burger whale triangle cube boat prop ring cat luna ship parcel marble bubble frost '
    'lantern top hand robot football marker'.split(),
    ['Planeur', 'Disque', 'Balle', 'Avion en papier', 'Oiseau en papier', 'Feuille', 'Carte',
     'Sachet lesté', 'Croissant', 'Faucon', 'Chouette', 'Abeille', 'Cerf-volant', 'Parachute',
     'Ours', 'Renard', 'Grenouille', 'Biplan', 'Étoile', 'Boule de neige', 'Corbeau', 'Mante',
     'Calmar', 'Hélicoptère', 'Cœur', 'Boomerang', 'Saturne', 'Soleil', 'Papillon', 'Prisme',
     'Hydravion', 'Hamburger', 'Baleine', 'Triangle', 'Cube', 'Bateau', 'Avion à hélice',
     'Anneau', 'Chat', 'Avion lunaire', 'Fusée de papier', 'Colis', 'Bille', 'Bulle',
     'Palet givré', 'Lanterne', 'Toupie', 'Gant mécanique', 'Robot', 'Ballon ovale', 'Balise']))
assert set(shapes) == set(toys['formes'])
sound_groups = {
    ('Aile légère','Passage d’air'): 'glider biplane prop seaplane chute crow hawk heli',
    ('Caoutchouc','Souffle feutré'): 'ball snowball frog football whale heart burger',
    ('Tôle fine','Souffle feutré'): 'cube marker lantern hand robot mantis bee',
    ('Rotation','Passage d’air'): 'moon disc star sun ring frost boomerang saturn top',
    ('Tissu','Souffle feutré'): 'bag bear cat owl fox squid parcel',
    ('Cartes','Passage d’air'): 'card triangle prism',
    ('Pétillement','Souffle feutré'): 'marble bubble',
    ('Papier plié','Passage d’air'): 'plane bird leaf kite butterfly boat luna ship',
}
sounds = {shape: cue for cue, group in sound_groups.items() for shape in group.split()}
assert sounds.keys() == shapes.keys()
buttons = {
    'special': 'Spéciale', 'specialForward': 'Avant + spéciale',
    'specialBack': 'Arrière + spéciale', 'specialDown': 'Bas + spéciale', 'super': 'Super',
    'spray': 'D avec le spray', 'gun': 'D au SOCOM',
}
cards = {'pistol': 'SOCOM', 'precision': 'PSG-1', 'tranq': 'MK22', 'burst': 'Rafale',
         'shotgun': 'Dispersion', 'grenade': 'Grenade', 'shuriken2': 'Shurikens',
         'carbine2': 'Carabine / double'}
pose_names = {'walk': 'Appui 1', 'passing': 'Passage 1', 'stride': 'Appui 2',
              'passingBack': 'Passage 2', 'jump': 'Saut', 'guard': 'Garde', 'ko': 'Chute',
              'hit': 'Recul', 'windup': 'Préparation', 'attack': 'Contact',
              'follow': 'Retour', 'crouch': 'Position basse'}
names = {uid: a['nomPersonnage'] for uid, a in actors.items()}
numbered = sorted(actors, key=lambda uid: (names[uid], actors[uid]['jeu'], uid))
human = {uid for uid in actors if actors[uid]['category'] not in kinds}
ordered = []
for uid in numbered:
    actor, g = actors[uid], generations[uid]
    for age in ages:
        if age in ('oc-child', 'oc-elder'):
            group = g['child' if age == 'oc-child' else 'elder']
            if not group['eligible']:
                assert 'design' not in group
                continue
            d = group['design']
        elif actor.get('tenue') == age:
            d = {'nom': actor['nom'], 'texte': actor['intention'], 'tailleCm': actor['heightCm'],
                 'portrait': actor['planche'], 'gestes': actor['gestes'], 'tenue': age}
        else:
            continue
        assert d['tenue'] == age and d['gestes'] and d['portrait']
        ordered.append(((uid, age), d))
outfits = dict(ordered)
assert len(outfits) == len(ordered) and {uid for uid, _ in outfits} == human
age_counts = Counter(age for uid, age in outfits)
retouches = Counter((r['uid'], r['tenue']) for p in fixes for r in p['acteurs'])
base = {}
extra = {}
uses = Counter()
gestures = Counter()
cartouches = []
order_codes = {}
views = {}
pose_map = {
    'walk': ('walk', 1), 'passing': ('walk', 2), 'stride': ('walk', 3), 'passingBack': ('walk', 4),
    'jump': ('jump', 3), 'guard': ('guard', 2), 'crouch': ('guard', 3),
    'hit': ('hit', 2), 'ko': ('hit', 3), 'windup': ('attack', 3),
    'attack': ('attack', 4), 'follow': ('attack', 5),
}
for table, role in [(versus,'Versus'), (arcade['planches'],'Arcade')]:
    for p in table:
        for r in p['acteurs']:
            key = (r['uid'], r['tenue'])
            assert key in outfits
            n=gestures[role,key]
            track=['shoot','launch'][n] if role=='Versus' else 'arcade'+str(n)
            gestures[role, key] += 1
            if role == 'Versus':
                for order in r['commandes']:
                    slot = order['slot']
                    assert (*key, slot) not in base
                    views[key+(slot,)]=track
                    order_codes[key+('Versus',slot,'')]='vs.'+slot
                    base[key + (slot,)] = (p['file'], order['tag'], order['nom'])
                    uses[role, key] += 1
                    cartouches.append((key, role, buttons[slot], order['nom'], '', p['file'],
                                       'Versus', slot, order['tag'], track))
            else:
                views[key+(r['objet'],)]=track
                extra[key + (r['objet'],)] = (p['file'], r['touche'], r['nom'])
for c in arcade['commandes']:
    key = (c['uid'], c['tenue'])
    uses['Arcade', key] += 1
    if 'from' in c:
        sheet, tag, title = base[key + (c['from'],)]
        assert tag == c['tag']
        button = buttons[c['slot']].replace('spéciale','D').replace('Spéciale','D')
        shared = 'Partagé'
    else:
        sheet, button, title = extra[key + (c['kind'],)]
        shared = 'Arcade'
    card = cards[c['card']] if c['card'] else ''
    order_codes[key+('Arcade',c['name'],card)]='dojo.'+c['name']+('.'+c['card'] if c['card'] else '')
    track=views[key+(c.get('from',c['kind']),)]
    cartouches.append((key,'Arcade',button,title,card,sheet,shared,c['name'],c['kind'],track))
assert len(order_codes) == len(cartouches) == release['commandes'] == 1812
assert len(base) == len({(i[0], i[7]) for i in cartouches if i[1] == 'Versus'})
assert len(extra) == sum(len(p['acteurs']) for p in arcade['planches'])
heights = {(r['uid'],r['costume']): r for r in load('gabarits')}
assert set(heights) == outfits.keys() and all(v['collision'] == v['collisionOrigine'] for v in heights.values())
assert not qa['errors'] and not fair['errors'] and not fair['combat']['faults']
assert fair['core']['replay']['verified']
assert {r['actors'][0][1] for r in fair['core']['variations']} == {'original','oc-child','oc-elder'}
assert all(r['verified'] and r['outcome'] == fair['core']['replay']['outcome'] for r in fair['core']['variations'])
assert qa['versus'] == len(outfits)
assert qa['launchesRendered'] == 2*len(base)
assert qa['arcadeRendered'] == 2*len(arcade['commandes'])
assert qa['flying'] == [2*toys['versus'], 2*toys['arcade']]
assert qa['dojo'] == ['training', 'snake_acid2', 'oc-child', 'oc-child', 'oc-elder']

assert qa['galleryChecks']['pairs'] == len(outfits)
assert qa['galleryChecks']['transitions'] == len(outfits) - len(human)
assert qa['galleryChecks']['both'] == sum((uid,'oc-child') in outfits and (uid,'oc-elder') in outfits for uid in human)

wb = xlsxwriter.Workbook(ROOT / 'Autres-vies.xlsx', {'strings_to_formulas':False, 'strings_to_urls':False})
wb.set_properties({'title':'Autres vies • Vestiaire CQC', 'author':'CQC',
                   'created':datetime(2026, 12, 30), 'comments':'Synthèse des registres du jeu et des contrôles sur navigateur.'})
navy, green, jade = '#0D2726', '#19483E', '#28634F'
gold, amber, ink, light = '#F1D493','#FBE7B7','#183630','#F4F8F5'
white = '#FFFFFF'


def fmt(**opts):
    return wb.add_format({'font_name':'Calibri', 'font_size':11, 'font_color':ink, 'valign':'vcenter', **opts})


ribbon = fmt(bg_color=jade, font_color=white, bold=True, font_size=10, indent=1)
title = fmt(bg_color=navy, font_color=white, bold=True, font_size=21, indent=1)
desc = fmt(bg_color=navy, font_color='#C9DFD1', font_size=11, indent=2, text_wrap=True)
nav = fmt(bg_color=amber, font_color=green, bold=True, align='center', underline=True)
head = fmt(bg_color=green, font_color=white, bold=True, indent=1, text_wrap=True)
number = fmt(bg_color='#E6F2EB', font_color=jade, font_size=22, bold=True, align='center', num_format='#,##0')
hero = fmt(bg_color=amber, font_color=navy, font_size=22, bold=True, align='center', num_format='#,##0')
slug = fmt(bg_color=green, font_color=white, bold=True, font_size=10, align='center')
guide = fmt(bg_color=light, font_color=ink, text_wrap=True, indent=1)
link = fmt(font_color='#126654', underline=True, align='center', text_wrap=True)
address = fmt(bg_color='#FFF5E1', font_color='#765013', font_size=10, indent=1)
stripe = fmt(bg_color=green,font_color=gold,bold=True,indent=1)
tag = fmt(bg_color='#E8F4EB',font_color='#0F653D',bold=True)
dim = fmt(font_color='#617169',bg_color='#EFF2EF')
available = fmt(font_color='#835308',bg_color='#FFF2D3',bold=True)
ratio = fmt(font_color=jade,bold=True,align='center',num_format='0%')
strong = fmt(font_color=navy,bold=True,indent=1)
cache = {}


def style(i, kind='text'):
    key = (i%2, kind)
    if key not in cache:
        options={'bg_color': light if i%2 else white, 'text_wrap':True, 'indent':1}
        if kind == 'name':
            options.update(bold=True, font_color=green)
        if kind in ('count','height','mid','url'):
            options.update(align='center',indent=0)
        if kind == 'count':
            options.update(num_format='#,##0;[Red](#,##0);"-"')
        if kind == 'height':
            options.update(num_format='0.0')
        if kind == 'url':
            options.update(underline=True,font_color='#106250',bold=True)
        if kind == 'id':
            options.update(font_name='Consolas', font_size=9, font_color='#476158')
        cache[key]=fmt(**options)
    return cache[key]


def setup(s, color):
    s.hide_gridlines(2)
    s.set_tab_color(color)
    s.set_landscape()
    s.set_paper(9)
    s.set_margins(.22,.22,.38,.38)
    s.set_footer('&L&8CQC     /     AUTRES VIES&R&8&A     •     &P / &N',{'margin':.16})
    s.fit_to_pages(1,0)
    s.set_zoom(90)


overview=wb.add_worksheet('Aperçu')
setup(overview,'#C58F35')
overview.set_column(0,7,17)
overview.merge_range('A1:H1','CQC      /      VESTIAIRE                                      ÉDITION DU 30 DÉCEMBRE 2026',ribbon)
overview.merge_range('A2:H2','Autres vies',title)
overview.merge_range('A3:H3','Quatre âges imaginés pour les fiches humaines. Les incarnations des autres épisodes restent jouables séparément.',desc)
overview.set_row(0,22)
overview.set_row(1,35)
overview.set_row(2,27)
overview.set_row(4,21)
overview.set_row(5,35)
overview.set_row(7,23)
overview.set_row(8,28)
overview.set_row(13,25)
overview.set_row(15,24)
overview.set_row(23,29)
overview.set_row(24,22)
for i in [9,10,11,12,16,17,18,19,20,21,22,25,26]:
    overview.set_row(i,21)
for i in [3,6,14]:
    overview.set_row(i,9)
overview.fit_to_pages(1,1)
overview.print_area('A1:H27')


def new_sheet(name, caption, line, widths, fields, count, freeze=1, color=jade):
    s=wb.add_worksheet(name)
    setup(s,color)
    for j,w in enumerate(widths):
        s.set_column(j,j,w)
    assert len(fields)==len(widths)
    s.set_row(0,22)
    s.set_row(1,34)
    s.set_row(2,29)
    s.set_row(3,31)
    s.write_url(0,0,"internal:'Aperçu'!A1",nav,'← Aperçu')
    s.merge_range(0,1,0,len(widths)-1,'CQC      /      AUTRES VIES                                   '+name.upper(),ribbon)
    s.merge_range(1,0,1,min(4,len(fields)-1),caption,title)
    s.merge_range(2,0,2,min(6,len(fields)-1),line,desc)
    for ri,last,form in [(1,4,title),(2,6,desc)]:
        for j in range(last+1,len(widths)):
            s.write_blank(ri,j,None,form)
    for j,h in enumerate(fields):
        s.write(3,j,h,head)
    if count:
        s.autofilter(3,0,3+count,len(fields)-1)
    s.repeat_rows(0,3)
    s.freeze_panes(4,freeze)
    s.print_area(0,0,3+count,len(fields)-1)
    return s


def write_row(s, row, cells, widths, formats=None, min_h=29):
    height=min_h
    for j,value in enumerate(cells):
        kind=(formats or {}).get(j,'text')
        s.write(row,j,value,style(row,kind))
        if isinstance(value,str):
            lines=sum(len(textwrap.wrap(text,max(7,int(widths[j]*.86)-2))) for text in value.splitlines())
            height=max(height,min(160,6+15*lines))
    s.set_row(row,height)


def mark(s, area, word, form):
    s.conditional_format(area, {'type':'cell','criteria':'==','value':'"'+word+'"','format':form})


def actor_name(uid):
    return names[uid]+' · '+actors[uid]['jeu']


def refs(keys):
    return '\n'.join(actor_name(k) for k in keys) or '—'


widths=[34,24,17,17,19,17,12,18,34,41,46,45,46,46,33]
s=new_sheet('Personnages','Personnages et périodes',
    '« Existe » couvre aussi les alias du même personnage. « Comparer » ouvre deux tenues d’une même fiche. Les colonnes I à K indiquent les autres incarnations.',
    widths,['Personnage','Épisode','Nature','Enfance','Autre période','Âge avancé','Créés','Côte à côte',
            'Déjà enfant','Incarnations liées','Déjà âgé','Motif enfant','Motif autre période','Motif âge avancé','Identifiant'],
    len(actors),2)
for i,uid in enumerate(numbered,4):
    a=actors[uid]
    c,e=(generations[uid][p] for p in ('child','elder'))
    def state(age):
        if uid not in human:
            return 'Hors série'
        return 'Créé' if age['eligible'] else 'Existe'
    middle=ages[a['tenue']] if 'tenue' in a else 'Existe' if uid in human else 'Hors série'
    made=int(c['eligible'])+int(e['eligible'])+int('tenue' in a)
    write_row(s,i,[names[uid],a['jeu'],kinds.get(a['category'],'Humaine'),state(c),middle,state(e),made,'',
        refs(c['existing']),refs(a['related']),refs(e['existing']),c['reason'],a['reason'],e['reason'],uid],
        widths,{0:'name',2:'mid',3:'mid',4:'mid',5:'mid',6:'count',14:'id'})
    s.write_formula(i,6,f'=COUNTIF(Tenues!$O$5:$O${len(outfits)+4},O{i+1})',style(i,'count'),made)
    if made:
        choices=[age for age in ages if (uid,age) in outfits]
        assert len(choices)==made
        target=choices[-1] if made>1 else 'original'
        query=f'?uid={uid}&tenue={choices[0]}&duo={target}'
        s.write_formula(i,7,f'=HYPERLINK(\'Aperçu\'!$B$26&"{query}","Comparer")',style(i,'url'),'Comparer')
for word,form in [('Créé',tag),('Jeune adulte',tag),('Âge adulte',tag),('Existe',available),('Hors série',dim)]:
    mark(s,'D5:F'+str(len(actors)+4),word,form)
s.set_column(11,13,46,None,{'level':1})

widths=[32,23,17,34,13,12,12,13,13,14,14,13,12,62,34,16,30,30]
s=new_sheet('Tenues','Créations jouables',
    'Ouvrir affiche la tenue dans le vestiaire. Le gabarit tient compte de la posture, du fauteuil ou du véhicule. Les tailles sont des estimations.',
    widths,['Personnage','Épisode','Âge','Tenue','Galerie','Taille (cm)','Gabarit (cm)','Poses','Tirs VS','Gestes arcade','Cmd. VS','Cmd. arcade',
            'Retouches','Intention du dessin','Identifiant','Code tenue','Portrait','Mouvements'],len(outfits),2,color='#B6833F')
for i,((uid,age),d) in enumerate(ordered,4):
    key=(uid,age)
    write_row(s,i,[names[uid],actors[uid]['jeu'],ages[age],d['nom'],'',d['tailleCm'],heights[key]['visuel'],13,
        gestures['Versus',key],gestures['Arcade',key],uses['Versus',key],uses['Arcade',key],retouches[key],
        d['texte'],uid,age,Path(d['portrait']).name,Path(d['gestes']).name],
        widths,{0:'name',2:'mid',3:'name',5:'height',6:'height',**{j:'count' for j in range(7,13)},**{j:'id' for j in range(14,18)}})
    s.write_formula(i,4,f'=HYPERLINK(\'Aperçu\'!$B$26&"?uid="&O{i+1}&"&tenue="&P{i+1},"Ouvrir")',style(i,'url'),'Ouvrir')
s.set_column(14,14,34,None,{'level':1})
s.set_column(15,15,16,None,{'level':1})
s.set_column(16,17,30,None,{'level':1})
s.conditional_format(4,12,3+len(outfits),12,{'type':'cell','criteria':'>','value':0,'format':available})
def pose_link(s,i,j,uid,age,track,step,label='Voir',code=None):
    query=f'?uid={uid}&tenue={age}&geste={track}&pose={step}'
    if code:
        query+='&ordre='+code
    if track=='technique':
        query+='&phase=active&ralenti=2'
    s.write_formula(i,j,f'=HYPERLINK(\'Aperçu\'!$B$26&"{query}","{label}")',style(i,'url'),label)


# Chaque ligne provient du relevé de l'exécution dans Chromium. Le point
# d'entrée est la première image active, y compris si les mouvements sont réduits.
types = {'melee': 'Corps à corps', 'recover': 'Récupération', 'observe': 'Observation',
         'mobility': 'Déplacement', 'mark': 'Marquage', 'trap': 'Piège', 'recallTrap': 'Rappel',
         'parry': 'Parade', 'buff': 'Renfort', 'reload': 'Recharge', 'heal': 'Soin',
         'stationaryMine': 'Mine', 'detonate': 'Déclenchement', 'chaff': 'Brouillage'}
inputs = {'light': 'J', 'heavy': 'K', 'low': 'Bas + J', 'throw': 'U', 'utility': 'L',
          'special': 'I', 'specialForward': 'Avant + I', 'specialDown': 'Bas + I',
          'specialBack': 'Arrière + I', 'super': 'O'}
motion_data = [(uid, age, k, v) for uid,age in outfits for k,v in study['techniques'][uid].items()]
assert len(motion_data) == study['normal']['events'] == 10 * len(outfits) - len(base)
assert sum(sum(row[3:6]) for *_,row in motion_data) == study['normal']['ticks']
assert sum(row[8] for *_,row in motion_data) == study['normal']['shown']
assert len({(uid, slot) for uid, _, slot, _ in motion_data}) == 2631
widths = [30, 18, 30, 17, 15, 20, 13, 12, 12, 12, 14, 21, 21, 33, 23, 24]
s = new_sheet('Techniques', 'Du premier geste à la reprise',
    'Versus hors tirs et lancers. Les durées sont en images à 60 Hz. « Voir » ouvre le début de l’action à demi-vitesse. Les touches sont celles de J1 par défaut.',
    widths, ['Personnage','Âge','Technique','Entrée J1','Action','Famille',
             'Préparation','Active','Retour','Total','Instants','Pose active','Épisode',
             'Identifiant','Commande','Type du jeu'], len(motion_data), 2)
for i,(uid,age,slot,row) in enumerate(motion_data,4):
    name,kind,tag_id,before,active,after,contact,drawing,exposures = row
    pose = 'Repos' if drawing=='idle' else pose_names[drawing]
    write_row(s,i,[names[uid],ages[age],name,inputs[slot],'',types[kind],
                    before,active,after,'',exposures,pose,actors[uid]['jeu'],uid,slot,tag_id],
              widths,{0:'name',1:'mid',3:'mid',6:'count',7:'count',8:'count',
                      9:'count',10:'count',11:'mid',13:'id',14:'id',15:'id'})
    pose_link(s,i,4,uid,age,'technique',contact,'Voir','vs.'+slot)
    s.write_formula(i,9,f'=SUM(G{i+1}:I{i+1})',style(i,'count'),before+active+after)
s.set_column(13,15,28,None,{'level':1,'hidden':True})
s.conditional_format(4,9,3+len(motion_data),9,{'type':'data_bar','bar_color':'#A2D8C7',
                     'bar_solid':True,'min_type':'num','min_value':0})
s.write_comment('K4','Nombre d’instants articulés de la séquence normale. Une même pose dessinée peut garder plusieurs instants.')
s.write_comment('J4','Préparation + durée active + retour, au rythme du combat. La pause de lecture avant et après le geste est exclue.')

widths=[31,18,16,34,30,15,15,15,23,28,18,23,17,24,32,28,21]
s=new_sheet('Commandes','Gestes à distance',
    'Chaque lien ouvre un instant du geste. « Partagé » renvoie au même dessin de départ en Versus et en Arcade, Dojo compris.',
    widths,['Personnage','Âge','Mode','Commande','Nom du coup','Avant','Départ','Après','Main','Pose du jeu','Poses en plus','Carte','Dessin','Planche','Identifiant','Action','Type'],
    len(cartouches),2)
hand_names={'pose':'Objet déposé','lâcher':'Objet lancé','conservé':'Objet conservé'}
for i,((uid,age),mode,command,name,card,page,source,slot,tag_id,track) in enumerate(
        sorted(cartouches,key=lambda p:(names[p[0][0]],p[0],p[1],p[2],p[4])),4):
    detail=flight[uid,age,track]
    drawings=len(detail['dessins'])
    write_row(s,i,[names[uid],ages[age],mode,command,name,'','','',hand_names[detail['objet']],
                   detail['nom'],drawings,card or '—',source,Path(page).name,uid,slot,tag_id],
              widths,{0:'name',1:'mid',2:'mid',8:'mid',10:'count',12:'mid',13:'id',14:'id',15:'id',16:'id'})
    for j,(step,label) in enumerate([(3,'Prêt'),(4,'Poser' if detail['objet']=='pose' else 'Lancer' if detail['objet']=='lâcher' else 'Départ'),(6,'Suite')],5):
        pose_link(s,i,j,uid,age,track,step,label,order_codes[(uid,age,mode,slot,card)])
s.set_column(13,16,31,None,{'level':1})
s.conditional_format(4,10,3+len(cartouches),10,{'type':'cell','criteria':'>','value':0,'format':available})
for term,form in [('Versus',tag),('Arcade',available)]:
    mark(s,f'C5:C{len(cartouches)+4}',term,form)
widths=[31,26,24,18,18,20,20,24,12,12,34]
s=new_sheet('Accessoires','Accessoires des enfants',
    'Au lancer, le bruit dépend du matériau. Le son de passage se déclenche quand le projectile frôle la cible. X et Y sont exprimés en pixels.',
    widths,['Personnage','Épisode','Accessoire','Couleur','Accent','Au lancer','Au passage','Planche','X','Y','Identifiant'],
    len(toys['dessins']),1,color='#D59C48')
colors={}
for i,x in enumerate(sorted(toys['dessins'],key=lambda t:(names[t['uid']],t['planche'],t['x'])),4):
    uid=x['uid']
    write_row(s,i,[names[uid],actors[uid]['jeu'],shapes[x['forme']],'','',*sounds[x['forme']],Path(x['planche']).name,
        x['x'],x['y'],uid],widths,{0:'name',5:'mid',6:'mid',7:'id',8:'mid',9:'mid',10:'id'})
    for j,color in enumerate(x['couleurs'],3):
        if color not in colors:
            rgb=[int(color[z:z+2],16)/255 for z in [1,3,5]]
            luma=sum(a*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for a,v in zip([.2126,.7152,.0722],rgb))
            colors[color]=fmt(bg_color=color,font_color='#07100E' if luma>.185 else white,font_name='Consolas',
                              bold=True,align='center')
        s.write(i,j,color.upper(),colors[color])
widths=[32,24,17,34,20,14,24,15,34]
s=new_sheet('Retouches','Corrections de poses',
    'Chaque retouche remplace un dessin du cycle principal. Le nombre de poses par tenue reste le même.',
    widths,['Personnage','Épisode','Âge','Tenue','Pose','Galerie','Nouvelle planche','Repère','Identifiant'],sum(retouches.values()))
for i,(sheet,d) in enumerate(((p['file'],r) for p in fixes for r in p['acteurs']),4):
    uid,age=d['uid'],d['tenue']
    write_row(s,i,[names[uid],actors[uid]['jeu'],ages[age],outfits[uid,age]['nom'],pose_names[d['pose']],'',
        Path(sheet).name,d['repere'],uid],widths,{0:'name',2:'mid',6:'id',7:'id',8:'id'})
    pose_link(s,i,5,uid,age,*pose_map[d['pose']])


comp=qa['galleryChecks']
replay=fair['core']['replay']
summary=[
    ('Galerie','Tenues comparées',comp['comparisons'],'Retour à l’original, choix d’âge, image de repos et pose de frappe.'),
    ('Galerie','Vues côte à côte',comp['pairs'],'Deux dessins visibles sur la même ligne de sol. Les portraits en buste s’affichent hors échelle.'),
    ('Galerie','Enfance et âge avancé',comp['both'],'Les deux âges inédits sont visibles côte à côte pour la même fiche de combat.'),
    ('Galerie','Passages entre âges',comp['transitions'],'En changeant de tenue, on retrouve la même pose de contact si elle existe.'),
    ('Galerie','Liens entre incarnations',comp['links'],'Les combattants des différents épisodes restent distincts.'),
    ('Galerie','Pilotes à pied',comp['pilots'],'Treize poses supplémentaires par pilote. La machine reste en combat.'),
    ('Versus','Créations essayées',qa['versus'],'Mêmes cellules observées à gauche et à droite avec le reflet attendu.'),
    ('Versus','Duels lancés',qa['duels'],'Présence des deux combattants dans le cadre. Les 790 tenues passent une fois.'),
    ('Arcade','Créations essayées',qa['core'],'Le moteur du Dojo propose une sélection plus restreinte que Versus.'),
    ('Tous modes','Rendus de poses',qa['rendered'],'Nombre de poses de combat effectivement dessinées, orientations et commandes comprises.'),
    ('Versus','Gestes à distance',qa['launchesRendered'],'Les positions d’émission sont mesurées sur le dessin de chaque geste.'),
    ('Arcade','Gestes à distance',qa['arcadeRendered'],'Les cartes, le SOCOM de Raiden et le spray de Zanzibar sont vérifiés séparément.'),
    ('Versus','Objets en vol',qa['flying'][0],'Accessoires des versions enfant vérifiés des deux côtés.'),
    ('Arcade','Objets en vol',qa['flying'][1],'Lecture sur le canevas avec et sans réduction des mouvements.'),
    ('Équité','Placements',fair['combat']['comparisons'],'Position, saut, accroupissement et portée comparés à la fiche originale.'),
    ('Équité','Frappes',fair['combat']['strikes'],'Essais à différentes distances, des deux côtés, sur un échantillon de combattants.'),
    ('Arcade','Rencontres de boss',len(fair['core']['bosses']),'Contrôle du pilote et des tenues proposés dans le menu.'),
    ('Arcade','Relecture contre Gander',replay['outcome']['frame'],'Images du combat. Même empreinte '+replay['outcome']['checksum']+' avec l’original, l’enfant, le jeune adulte et la version âgée.'),
]
source_file=['controle.json']*(len(summary)-4)+['equite.json']*4
release_checks=[
    ('Galerie','Commandes et tenues',release['commandes'],'Chaque commande pointe vers son geste et son projectile dans le bon mode. Une commande peut emprunter la pose d’une autre.'),
    ('Galerie','Projectiles différents',release['variantes'],'Ces commandes donnent un autre projectile que le premier choix associé à la même pose. La galerie conserve la commande choisie.'),
    ('Galerie','Gestes à distance',release['gestes'],'Tous les dessins de départ des tenues concernées. Plusieurs commandes peuvent partager un dessin.'),
    ('Galerie','Départs avec main libérée',release['empreintes'],'Le personnage lâche l’objet. La main ouverte remplace la main qui le tenait.'),
    ('Galerie','Gestes avec deux poses de plus',release['accompagnements'],'Deux dessins du corps entier prolongent le lâcher. Les autres mouvements gardent leur animation de main.'),
    ('Galerie','Images vérifiées en vol',release['images'],'Quatre moments observés dans les deux orientations pour chaque geste.'),
    ('Galerie','Images de dépôt',release['depots'],'Six objets dessinés pour les mallettes de Fatman, les bobines de Viper et les disques de Python.'),
]
summary+=release_checks
source_file+=['lachers.json']*len(release_checks)
extra_checks=[
    ('Versus','Techniques hors tirs',study['normal']['events'],'Chaque couple tenue et commande est vérifié sur l’intégralité du geste en Versus.'),
    ('Versus','Instants du geste',study['normal']['shown'],'L’aperçu prend les poses et les durées des gestes de chaque combattant. Le total inclut les maintiens articulés d’un même dessin.'),
    ('Versus','Temps de jeu',study['normal']['ticks'],'Contrôles à 60 Hz. La pose active et ses deux phases voisines sont vérifiées dans le moteur.'),
    ('Versus','Mouvements réduits',study['reduit']['ticks'],'Même durée de simulation. Les instants intermédiaires sont retirés.'),
    ('Galerie','Poses articulées',joints['poses'],'Douze poses par tenue. La treizième, à terre, reste immobile.'),
    ('Galerie','Rendus articulés',joints['rendus'],'Deux orientations. Contrôle du contour, des raccords et des semelles au sol.'),
]
summary+=extra_checks
source_file+=['techniques.json']*4+['appuis.json']*2
widths=[22,38,19,80,22]
s=new_sheet('Contrôles','Vérifications dans le jeu',
    'Ces contrôles mesurent les comportements et la présence des dessins. La ressemblance et la continuité graphique demandent aussi un regard humain.',
    widths,['Périmètre','Vérification','Nombre','Ce qui est vérifié','Fichier source'],len(summary))
for i,(scope,name,value,note) in enumerate(summary,4):
    write_row(s,i,[scope,name,value,note,source_file[i-4]],widths,{0:'name',2:'count',4:'id'},34)

end=len(outfits)+4
blocks=[
    ('A','B','FICHES HUMAINES',len(human),f'=COUNTIF(Personnages!C5:C{len(actors)+4},"Humaine")'),
    ('C','D','TENUES JOUABLES',len(outfits),f'=COUNTA(Tenues!D5:D{end})'),
    ('E','F','POSES DE BASE',13*len(outfits),f'=SUM(Tenues!H5:H{end})'),
    ('G','H','GESTES À DISTANCE',sum(gestures.values()),f'=SUM(Tenues!I5:J{end})'),
]
for a,b,n,v,formula in blocks:
    overview.merge_range(a+'5:'+b+'5',n,slug)
    form=hero if a=='C' else number
    overview.merge_range(a+'6:'+b+'6','',form)
    overview.write_formula(a+'6',formula,form,v)
overview.merge_range('A8:H8','01     /     TENUES PAR ÂGE',stripe)
overview.merge_range('A9:B9','Âge de la création',head)
for j,label in enumerate(['Prévues','Jouables','Couverture','Poses de base','Gestes VS','Gestes arcade'],2):
    overview.write(8,j,label,head)
for i,(age,caption) in enumerate(ages.items(),10):
    if age in ('oc-child','oc-elder'):
        field='child' if age=='oc-child' else 'elder'
        k=sum(d[field]['eligible'] for d in generations.values())
    else:
        k=sum(r['category']==age[3:] for r in actors.values())
    assert k==age_counts[age]
    overview.merge_range(f'A{i}:B{i}',caption,strong)
    overview.write_number('C'+str(i),k,style(i,'count'))
    overview.write_formula('D'+str(i),f'=COUNTIF(Tenues!$C$5:$C${end},A{i})',style(i,'count'),k)
    overview.write_formula('E'+str(i),f'=IFERROR(D{i}/C{i},0)',ratio,1)
    for c,col,role in [('F','H',''),('G','I','Versus'),('H','J','Arcade')]:
        v=sum(z for (source,(_,outfit)),z in gestures.items() if source==role and outfit==age) if role else 13*k
        overview.write_formula(c+str(i),f'=SUMIF(Tenues!$C$5:$C${end},A{i},Tenues!${col}$5:${col}${end})',style(i,'count'),v)
assert len(extra)==sum(len(p['acteurs']) for p in arcade['planches'])==72
overview.merge_range('A14:B14','Total',head)
for c,v in [('C',len(outfits)),('D',len(outfits)),('E',1),('F',13*len(outfits)),
            ('G',sum(len(p['acteurs']) for p in versus)),('H',len(extra))]:
    form=fmt(bg_color=green,font_color=white,bold=True,align='center',num_format='0%' if c=='E' else '#,##0')
    fn='=IFERROR(D14/C14,0)' if c=='E' else f'=SUM({c}10:{c}13)'
    overview.write_formula(c+'14',fn,form,v)
overview.conditional_format('E10:E13',{'type':'data_bar','bar_color':'#B3E5CF','min_type':'num','min_value':0,
                                       'max_type':'num','max_value':1})
overview.merge_range('A16:H16','02     /     OUVRIR UN REGISTRE',stripe)
registers=[
    ('Personnages',f'{len(actors)} fiches. Comparer deux âges côte à côte. Les alias et les âges existants sont indiqués.'),
    ('Tenues',f'{len(outfits)} créations. Ouvrir la galerie, lire les intentions et comparer les tailles.'),
    ('Techniques',f'{len(motion_data)} gestes hors tirs et lancers. Ouvrir la phase active, comparer les âges et les durées.'),
    ('Commandes',f'{len(base)} tirs et lancers en Versus et {len(arcade["commandes"])} en Arcade. Chaque lien ouvre la technique, le mode et la carte à l’instant choisi.'),
    ('Accessoires',f'{len(toys["dessins"])} dessins pour les enfants. Les {len(shapes)} formes en vol reprennent les couleurs des objets tenus.'),
    ('Retouches',f'{sum(retouches.values())} poses corrigées sur {len(retouches)} tenues, sans double comptage.'),
    ('Contrôles','Rendus sur navigateur, essais au format mobile, collisions, duels et relecture contre Gander.'),
]
for i,(name,meaning) in enumerate(registers,17):
    overview.merge_range(f'A{i}:B{i}','',nav)
    overview.write_url('A'+str(i),f"internal:'{name}'!A1",nav,name+'   →')
    overview.merge_range(f'C{i}:H{i}',meaning,guide)
overview.merge_range('A24:H24','Les versions déjà présentes couvrent 17 fiches pour l’enfance et 63 pour l’âge avancé. Les 61 fiches non humaines ou sans pilote identifiable restent à part. Seules les tenues prévues dans cette série entrent dans le calcul de couverture.',guide)
overview.merge_range('A25:H25','03     /     LIENS DU JEU',stripe)
overview.write('A26','Galerie',strong)
overview.merge_range('B26:H26',PREVIEW,address)
overview.write_url('A27',PR,link,'PR 47')
overview.merge_range('B27:H27','Les essais ouvrent l’aperçu Vercel de la branche. Modifiez B26 pour ouvrir une autre instance du jeu.',guide)
wb.close()
