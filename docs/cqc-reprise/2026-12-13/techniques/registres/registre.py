"""Build the Versus reference. With no argument, capture a fresh browser roster.
Use the garde.json checked by ../duels.mjs for the same revision of the game.
Example: TMPDIR=/dev/shm python -B registre.py [path/to/live.json]
Requires Python 3.10+, XlsxWriter and (for browser capture) Node 22+, Playwright, Chromium.
"""
from collections import defaultdict
from datetime import datetime
from io import BytesIO
import json
import os
from pathlib import Path
import re
from subprocess import check_output
import sys
from tempfile import NamedTemporaryFile

import xlsxwriter
from xlsxwriter.utility import xl_col_to_name

HERE=Path(__file__).resolve().parent
OUT=HERE/'CQC-Techniques-20261213.xlsx'
SLOTS={
    'light':('Léger','J'), 'heavy':('Fort','K'), 'low':('Bas','↓ + J'),
    'throw':('Saisie','U'), 'special':('Spécial','I'), 'specialDown':('Spécial bas','↓ + I'),
    'specialForward':('Spécial avant','Avant + I'), 'specialBack':('Spécial arrière','Arrière + I'),
    'super':('Super','O'), 'utility':('Utilitaire','L'),
}
KINDS={'melee':'Contact','mobility':'Mobilité','projectile':'Distance','mark':'Marquage',
       'buff':'État temporaire','heal':'Soin','recover':'Régénération','reload':'Recharge',
       'trap':'Piège','detonate':'Activation','parry':'Parade','stationaryMine':'Zone différée',
       'observe':'Observation','chaff':'Brouillage','recallTrap':'Rappel'}
EFFECTS={'elan':'Élan','retrait':'Retrait','garde':'Garde','jauge':'Jauge','reserve':'Réserve',
         'soin':'Soin','lecture':'Lecture','pression':'Pression','rupture':'Rupture','ralentir':'Lenteur',
         'rebond':'Rebond','purge':'Purge','ouverture':'Ouverture','abri':'Abri'}
BUFFS={'taunt':'Provocation','armor':'Armure','cloak':'Camouflage','barrier':'Barrière',
       'reactive':'Riposte','power':'Puissance'}
STATES={'shock':'Choc','drowsy':'Somnolence','marked':'Marquage','poison':'Poison','slow':'Lenteur','burn':'Brûlure'}
LEVELS={'high':'Haut','mid':'Milieu','low':'Bas','throw':'Saisie'}
BASIS={
    'adaptation':('Adaptation','Les techniques et leurs valeurs sont propres à cette incarnation dans CQC.'),
    'simulation':('Simulation','Le duel simule un rôle de soutien ou un exercice. Il ne décrit pas un événement du récit.'),
    'loadout':('Équipement de jeu','Le profil représente une configuration de jeu précise. Les autres configurations peuvent différer.'),
    'prototype':('Prototype','Le profil repose sur une interprétation de jeu, avec des comportements et des valeurs provisoires.'),
    'original':('Création CQC','Ce profil a été créé pour CQC. Ses actions et son équilibrage appartiennent à ce jeu.'),
}
GROUND={'reload','recover','heal','trap','stationaryMine','recallTrap','observe'}
def clean(text):
    return re.sub(r'\s+',' ',re.sub(r'\s*(?:;| : )\s*',' · ',text)).strip()


def conditions(m):
    out=[]
    kind=m['kind']
    if m['level']=='throw':
        out.append('Saisie au sol, cible au sol et sans protection')
    elif kind in GROUND or m.get('launchSelf') or m.get('blink'):
        out.append('Au sol')
    if m.get('requiresStagger'):
        out.append('Cible encore en réaction, impact depuis moins de 40 images')
    if m.get('requiresStillFrames'):
        out.append(f"Cible visible au sol, immobile {m['requiresStillFrames']} images")
    if kind=='observe':
        out.append('Trace visible récente')
    elif kind=='recallTrap':
        out.append('Piège allié à portée')
    elif kind=='detonate':
        out.append('Piège personnel actif')
    elif kind=='heal':
        out.append('Vie grise et budget de soin disponibles')
    elif kind=='parry':
        out.append('Parade de contact' if m['parryMode']=='melee' else 'Parade de projectile')
    if m.get('remoteOnly'):
        out.append('Activation distincte')
    if m.get('disarm'):
        out.append('Désarmement temporaire')
    if m.get('selfDamage'):
        out.append(f"Coût de vie {m['selfDamage']}")
    return ' · '.join(out) or '—'


def details(m,resource):
    info=[]
    if m.get('status') in STATES:
        info.append(STATES[m['status']])
    if m.get('buff') in BUFFS:
        info.append(BUFFS[m['buff']])
    if m['kind']=='reload':
        info.append('Réserve pleine')
    elif m['kind']=='recover':
        sign='−' if resource['kind'] in ('heat','cost') else '+'
        info.append(f"{sign}{m.get('restore',28)} de ressource")
    elif m['kind']=='mark':
        info.append('Cible marquée')
    elif m['kind']=='heal':
        info.append(f"Jusqu’à {m.get('heal',250)} de vie grise")
    if m.get('target')=='enemy':
        info.append('Sur le rival')
    if m.get('duration'):
        info.append(str(m['duration'])+' images')
    if m.get('restoreEnergy'):
        info.append('Récupération conditionnelle')
    if m.get('lowProfile'):
        info.append('Profil bas')
    return ' · '.join(info) or '—'


def read_live():
    raw=(Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else
         check_output(['node',str(HERE/'capture.mjs')],env=os.environ))
    roster=json.loads(raw)
    assert len(roster)==len({f['uid'] for f in roster})==382
    assert len({f['combat']['signature']['name'] for f in roster})==382
    bindings=(HERE.parents[4]/'public/cqc/modules/unified-versus-v055.html').read_text()
    defaults=bindings.split('DEFAULT_BINDINGS48={p1:{',1)[1].split('}',1)[0]
    for slot,key in {'light':'KeyJ','heavy':'KeyK','special':'KeyI','throw':'KeyU',
                     'utility':'KeyL','super':'KeyO','d':'ArrowDown','g':'Space','dash':'ShiftRight'}.items():
        assert f"{slot}:'{key}'" in defaults
    styles=(HERE.parents[4]/'public/cqc/src/cqc-styles.js').read_text()
    assert re.search(r'p\.cooldowns\.signature\s*=\s*180\b',styles)
    return sorted(roster,key=lambda f:(f['name'].casefold(),f['ep'],f['uid']))


def collect(roster):
    profiles,techniques,links=[],[],[]
    bonus=defaultdict(list)
    # These are the observed blocks against the immediate follow-up only.
    observations=json.loads((HERE/'garde.json').read_text(encoding='utf-8'))
    blocked={(item['uid'],item['from'],item['to']) for item in observations}
    available={(f['uid'],a,b) for f in roster for a,b in f['combat']['links']}
    assert len(blocked)==len(observations)==44 and len(available)==795
    assert blocked<=available,blocked-available
    for f in roster:
        c=f['combat']
        uid,name,episode=f['uid'],f['name'],f['ep']
        display=name+'  ·  '+episode
        sig,r,m,couple=c['signature'],c['resource'],c['moves'],c['links']
        assert set(m)==set(SLOTS),uid
        assert [sig['from'],sig['to']] in couple
        assert len(couple)==len(set(tuple(pair) for pair in couple))
        assert not any(ch in display for ch in '*?~')
        bonus[sig['bonus']].append(sig['effect'])
        link_inputs=[]
        for a,b in couple:
            route=SLOTS[a][1]+' → '+SLOTS[b][1]
            active=(a,b)==(sig['from'],sig['to'])
            if active:
                command=route
                path=m[a]['name']+' → '+m[b]['name']
            link_inputs.append(route)
            guard='Oui' if (uid,a,b) in blocked else 'Non'
            # A short recovery can end the opening action before the 12-frame cap.
            last=m[a]['startup']+m[a]['active']+min(12,m[a]['recovery'])-1
            links.append([name,episode,'Signature' if active else 'Liaison',route,m[a]['name'],
                          m[b]['name'],guard,sig['name'] if active else '—',sig['effect'] if active else '—',
                          m[a]['startup'],last,m[b]['cost'],m[b]['meter'],uid])
        signed=r['kind'] in ('heat','cost')
        consumption='Accumulation' if signed else 'Dépense'
        basis,limit=BASIS[c['evidence']]
        role=clean(c['role'])
        passive=clean(c['passive']['desc'])
        profiles.append([display,name,episode,role,sig['name'],command,path,EFFECTS[sig['bonus']],
                         clean(sig['effect']),clean(sig['style']),c['passive']['name'],passive,r['label'],
                         r['max'],consumption,'   /   '.join(link_inputs),basis,limit,uid,
                         r['regen'],len(couple),clean(f['role'])])
        for slot,(kind,key) in SLOTS.items():
            move=m[slot]
            assert move['slot']==slot and move['name']
            marker=('Départ' if slot==sig['from'] else 'Suite' if slot==sig['to'] else '—')
            level=LEVELS[move['level']] if move['kind'] in ('melee','projectile') else '—'
            techniques.append([name,episode,kind,key,move['name'],marker,KINDS[move['kind']],level,
                               move['startup'],move['active'],move['recovery'],move.get('cooldown',0),
                               move['damage'],move['cost'],move['meter'],conditions(move),details(move,r),
                               r['label'],consumption,uid,uid+'|'+slot])
    assert len({r[0].casefold() for r in profiles})==len(profiles)
    assert len({r[-1] for r in techniques})==len(techniques)==3820
    effects=[]
    for key,values in sorted(bonus.items()):
        assert len(set(values))==1
        effects.append([EFFECTS[key],clean(values[0]),len(values),180])
    return profiles,techniques,links,effects


def render(profiles,techniques,links,effects):
    stream=BytesIO()
    wb=xlsxwriter.Workbook(stream,{'in_memory':True,'strings_to_formulas':False,'strings_to_urls':False})
    wb.set_properties({'author':'CQC','title':'CQC • Techniques et signatures du Versus','created':datetime(2026,12,13)})
    ink,green,gold='#102C35','#126554','#FCE8B6'

    def style(**kwargs):
        return wb.add_format({'font_name':'Calibri','font_size':11,'font_color':ink,'valign':'vcenter',
                              'indent':1,'text_wrap':True,**kwargs})
    title=style(font_color='white',font_size=16,bg_color=ink,bold=True)
    heading=style(font_color='white',bold=True,bg_color=green)
    caption=style(font_color='#124D44',bg_color='#DEF1EB')
    nav=style(font_color=ink,underline=True,bold=True,bg_color='#DEF1EB',align='center',indent=0)
    select=style(font_size=13,bold=True,bg_color=gold,border=1,border_color='#BA8726')
    signature=style(bg_color='#E3F3E9',font_color=green,bold=True)
    alternate=[style(bg_color=c) for c in ('#FFFFFF','#F0F5F6')]
    number=[style(bg_color=c,align='center',indent=0) for c in ('#FFFFFF','#F0F5F6')]
    mark=style(bg_color=gold,bold=True,align='center',indent=0)
    command_style=style(bg_color='#DAE8F2',font_color='#1F4965',bold=True,align='center',indent=0)
    core=style(font_color='white',bold=True,bg_color=ink,indent=0,align='center')
    colors={'Fiche':ink,'Profils':'#187766','Techniques':'#327094','Liaisons':'#AB7225','Effets':'#75629E','Guide':ink}
    tabs={name:wb.add_worksheet(name) for name in colors}
    for name,ws in tabs.items():
        ws.set_tab_color(colors[name])
        ws.hide_gridlines(2)
        ws.set_zoom(85)
        ws.set_landscape()
        ws.set_paper(9)
        ws.fit_to_pages(1,0)
        ws.set_footer('&LCQC   /   '+name+'&R&P  /  &N')
        ws.set_margins(.25,.25,.3,.4)

    def jump(ws,i,j,name):
        ws.write_url(i,j,f"internal:'{name}'!A1",nav,name)

    def grid(name,label,caption_text,headers,widths,data,fixed=1,highlight=-1,controls=()):
        ws=tabs[name]
        total=len(headers)
        assert len(widths)==total
        for j,w in enumerate(widths):
            ws.set_column(j,j,w)
        ws.merge_range(0,0,0,2,label,title)
        jump(ws,0,3,'Fiche')
        if total>=5:
            jump(ws,0,4,'Guide')
        ws.set_row(0,34)
        ws.merge_range(1,0,1,min(5,total-1),caption_text,caption)
        ws.set_row(1,36)
        ws.set_row(2,34)
        ws.write_row(2,0,headers,heading)
        ws.freeze_panes(3,fixed)
        ws.autofilter(2,0,len(data)+2,total-1)
        ws.repeat_rows(0,2)
        for i,row in enumerate(data,3):
            assert len(row)==total
            count=1
            for j,value in enumerate(row):
                fmt=number[i%2] if isinstance(value,(float,int)) else alternate[i%2]
                if j in controls:
                    fmt=command_style
                elif j==highlight and value!='—' and value!='Liaison':
                    fmt=signature
                if isinstance(value,str):
                    count=max(count,1+len(value)//max(4,int(widths[j]*.82)-2))
                ws.write(i,j,value,fmt)
            ws.set_row(i,max(25,7+count*14))
        return ws

    grid('Profils','Versus    /    Incarnations',
         'Filtrez par épisode, signature ou ressource. La première colonne alimente le sélecteur de la fiche. Un costume conserve le profil de son incarnation.',
         ['Choix de la fiche','Personnage','Épisode','Rôle dans le duel','Signature','J1','Coups de signature',
          'Bonus','Effet du deuxième impact','Style','Passif','Détail du passif','Ressource','Plafond',
          'Coût appliqué','Liaisons J1','Fondement','Limite du profil','UID','Régén. par image','Liaisons','Rôle du registre'],
         [43,33,28,37,32,20,51,21,57,55,31,57,29,14,20,42,26,58,44,18,14,35],
         profiles,fixed=1,highlight=4,controls=(5,))
    moves=grid('Techniques','Versus    /    Les dix commandes',
         'J1 utilise les touches par défaut. Les temps sont en images. Le coût de ressource suit le sens indiqué par le profil. La jauge tactique a son propre coût.',
         ['Personnage','Épisode','Commande','J1','Technique','Signature','Action','Niveau','Début','Actif','Retour','Délai',
          'Dégâts de base','Coût','Jauge','Exigences et contexte','Autres effets','Ressource','Coût appliqué','UID','Clé de calcul'],
         [35,27,23,19,43,17,24,17,12,12,13,13,16,12,13,51,46,28,20,43,64],
         techniques,fixed=2,highlight=5,controls=(3,))
    moves.set_column(20,20,64,None,{'hidden':True})
    guarded=[row for row in links if row[6]=='Oui']
    signatures=sum(row[2]=='Signature' for row in guarded)
    sequences=grid('Liaisons','Versus    /    Liaisons après impact',
         'À courte portée et au délai minimal, le défenseur humain de référence a-t-il pu bloquer la suite après le premier impact ? Filtrez la colonne G. Le Guide précise les conditions de cet essai.',
         ['Personnage','Épisode','Type','J1','Premier coup','Suite','Garde reprise ?','Signature','Effet','Début','Fin incluse',
          'Coût de la suite','Jauge de la suite','UID'],
         [35,28,19,27,40,40,21,33,58,14,16,18,19,43],links,fixed=2,highlight=2,controls=(3,))
    sequences.conditional_format(3,6,len(links)+2,6,{'type':'cell','criteria':'==','value':'"Oui"',
                                  'format':wb.add_format({'bold':True,'bg_color':gold,'font_color':ink})})
    fx=grid('Effets','Versus    /    Bonus des signatures',
            'Un bonus se déclenche au second impact confirmé sur le même adversaire. Le délai propre au combattant est de 180 images de simulation, soit trois secondes.',
            ['Bonus','Effet en jeu','Incarnations','Délai en images'],[24,82,20,21],effects)
    fx.fit_to_pages(1,1)
    fx.set_zoom(95)

    guide=tabs['Guide']
    guide.set_column(0,0,27)
    for col in range(1,6):
        guide.set_column(col,col,22)
    guide.merge_range('A1:E1','CQC    /    Lire le registre du Versus',title)
    jump(guide,0,5,'Fiche')
    guide.set_row(0,36)
    guide.fit_to_pages(1,1)
    guide_rows=[
        ('Choisir une incarnation','Dans Fiche, sélectionnez la case jaune B3 puis le combattant et son épisode dans la liste. Les vues Profils, Techniques et Liaisons acceptent les filtres et le tri.'),
        ('Périmètre',f'{len(profiles)} incarnations, dont Parallaxe en option, fournissent {len(techniques)} commandes et {len(links)} liaisons. Les rôles et les valeurs sont des adaptations pour ce jeu.'),
        ('Clavier J1','Les touches sont réassignables. Par défaut, ← et → déplacent, ↑ saute, ↓ accroupit, Espace protège et Maj droite permet la ruée. Avant et arrière suivent le sens du combattant.'),
        ('Commandes','J donne le léger, K le fort, ↓ + J le bas, U la saisie, I le spécial, O le super et L l’utilitaire. Maintenez une direction avec I pour la variante correspondante.'),
        ('Signature','Liez les deux coups indiqués sur la même cible. Les deux doivent toucher directement. Une garde ou une attaque interrompue ne valide pas la signature. Le bonus revient après 180 images.'),
        ('Liaisons','Une liaison permet d’interrompre un coup confirmé pour le suivant. Elle exige ses propres ressources et un délai écoulé. La chaîne accepte au plus deux transitions successives.'),
        ('Créneau','Début et Fin incluse se lisent sur le compteur du premier coup, une fois le contact confirmé. La liaison reste possible pendant les 12 premières images de récupération, ou moins si le coup finit avant.'),
        ('Garde reprise ?',f'Le défenseur a bloqué la suite de {len(guarded)} liaisons sur {len(links)}, dont {signatures} signatures. Les {len(links)-len(guarded)} autres ont touché dans cet essai. La distance, le délai et le rival peuvent modifier le résultat.'),
        ('Défenseur de référence','À courte portée, le défenseur humain est Solid Snake de MGS1, remplacé par Meryl de MGS1 face à Solid Snake. L’écart initial est de 36 unités. Une image neutre précède le premier coup.'),
        ('Délai minimal','Dès l’image suivant le premier impact, l’attaquant lance la suite et le défenseur maintient la garde adaptée, basse si nécessaire. Le test couvre les deux côtés sans bonus d’entraînement.'),
        ('Temps de jeu','À vitesse normale, 60 images de simulation valent une seconde. Début désigne le déclenchement, Actif la durée active et Retour la récupération. Délai désigne l’attente avant réutilisation.'),
        ('Dégâts','Les points indiqués sont des valeurs de base. Les bonus, le nombre de touches, les réductions de combo et la défense modifient le résultat réel. Les valeurs ne s’additionnent pas automatiquement.'),
        ('Ressource','La dépense exige un solde suffisant. La chaleur et le COST s’accumulent et ne doivent pas dépasser le plafond. La régénération s’applique hors attaque après un délai de 80 images.'),
        ('Jauge','Le coût tactique est prélevé sur une jauge de 100 points indépendante de la ressource. Certaines options d’entraînement ou de match modifient les contraintes.'),
        ('Vie grise','Une récupération reste limitée par la quantité de vie grise et le budget de soin de la manche. Un tiret indique qu’aucune exigence supplémentaire n’est indiquée pour cette case.'),
        ('Fondements','Le registre reprend les données du Versus. Une simulation de soutien, un équipement de jeu ou un prototype ne constitue pas une affirmation sur le récit officiel. Les animations et les finishers sont hors de cette fiche.'),
    ]
    for i,(label,body) in enumerate(guide_rows,2):
        guide.write(i,0,label,heading)
        guide.merge_range(i,1,i,5,body,alternate[i%2])
        guide.set_row(i,44)

    # Match by stable keys so sorting either source table keeps the sheet correct.
    ws=tabs['Fiche']
    ws.activate()
    ws.fit_to_pages(1,1)
    ws.set_zoom(80)
    for j,w in enumerate([20,17,32,11,10,10,11,11,10,11,45]):
        ws.set_column(j,j,w)
    ws.set_column(11,11,25,None,{'hidden':True})
    ws.print_area('A1:K26')
    ws.merge_range('A1:C1','CQC    /    Fiche de combat',title)
    ws.merge_range('D1:K1','VERSUS     •     COMMANDES J1     /     '+str(len(profiles))+' INCARNATIONS',title)
    ws.set_row(0,34)
    ws.merge_range('A2:K2','Ouvrez la liste en B3 pour changer de personnage. Les touches indiquées correspondent aux réglages par défaut et peuvent être réassignées.',caption)
    ws.set_row(1,27)
    p=profiles[0]
    ws.write('A3','Incarnation',heading)
    ws.merge_range('B3:K3',p[0],select)
    ws.set_row(2,34)
    ws.set_selection('B3')
    wb.define_name('Incarnations',f"='Profils'!$A$4:$A${len(profiles)+3}")
    ws.data_validation('B3',{'validate':'list','source':'=Incarnations','ignore_blank':False,
                             'error_title':'Incarnation inconnue','error_message':'Choisissez une entrée de la liste.'})
    ws.write_formula('L3','=MATCH($B$3,Incarnations,0)',None,1)

    def find(tab,col,last,key):
        c=xl_col_to_name(col)
        return f"INDEX('{tab}'!${c}$4:${c}${last},{key})"

    def field(area,index,fmt):
        start=area.split(':')[0]
        if start!=area:
            ws.merge_range(area,'',fmt)
        ws.write_formula(start,'='+find('Profils',index,len(profiles)+3,'$L$3'),fmt,p[index])

    field('L4',18,None)
    ws.write('A4','Rôle',heading)
    field('B4:C4',3,alternate[0])
    ws.merge_range('D4:E4','Ressource',heading)
    field('F4:H4',12,alternate[1])
    ws.merge_range('I4:J4','Plafond',heading)
    field('K4',13,alternate[1])
    ws.write('A5','Signature',heading)
    field('B5:C5',4,signature)
    field('D5:F5',5,mark)
    field('G5:K5',6,signature)
    ws.write('A6','Bonus',heading)
    field('B6:C6',7,signature)
    field('D6:K6',8,alternate[1])
    ws.write('A7','Style',heading)
    field('B7:K7',9,alternate[0])
    ws.write('A8','Passif',heading)
    field('B8:C8',10,alternate[1])
    field('D8:K8',11,alternate[1])
    ws.write('A9','Liaisons J1',heading)
    field('B9:K9',15,command_style)
    for i,h in enumerate([40,35,40,32,52,29],3):
        ws.set_row(i,h)
    ws.write_row('A10',['Commande','J1','Technique','Début','Actif','Retour','Dégâts','Coût','Jauge','Délai','Conditions et effets'],core)
    ws.set_row(9,28)
    for i,slot in enumerate(SLOTS):
        n=i+11
        row=techniques[i]
        end=len(techniques)+3
        ws.write_formula('L'+str(n),f'=MATCH($L$4&"|{slot}",Techniques!$U$4:$U${end},0)',None,i+1)
        key=f'$L{n}'
        ws.set_row(n-1,42)
        for j,col in enumerate((2,3,4,8,9,10,12,13,14,11)):
            formula='='+find('Techniques',col,end,key)
            fmt=command_style if j==1 else number[i%2] if j>2 else alternate[i%2]
            ws.write_formula(n-1,j,formula,fmt,row[col])
        req,detail=[find('Techniques',k,end,key) for k in (15,16)]
        form=f'=IF({req}="—",{detail},IF({detail}="—",{req},{req}&" · "&{detail}))'
        cached=' · '.join(v for v in row[15:17] if v!='—') or '—'
        ws.write_formula(n-1,10,form,alternate[i%2],cached)
    ws.write('A21','Coût appliqué',heading)
    field('B21:C21',14,mark)
    ws.merge_range('D21:K21','Chaleur et COST s’accumulent. Les autres ressources se dépensent. La jauge tactique est distincte.',caption)
    ws.set_row(20,34)
    ws.merge_range('A22:K22','Les durées sont en images de simulation. Le bonus exige deux contacts confirmés sur le même rival et revient en 180 images, soit 3 s. Les dégâts affichés sont les valeurs de base.',caption)
    ws.set_row(21,35)
    ws.write('A23','Fondement',heading)
    field('B23:C23',16,alternate[0])
    field('D23:K23',17,alternate[0])
    ws.set_row(22,40)
    ws.write('A24','Identifiant',heading)
    field('B24:K24',18,alternate[1])
    ws.set_row(23,25)
    jump(ws,25,0,'Guide')
    jump(ws,25,1,'Profils')
    jump(ws,25,2,'Techniques')
    ws.merge_range('D26:G26','',nav)
    jump(ws,25,3,'Liaisons')
    ws.merge_range('H26:K26','',nav)
    jump(ws,25,7,'Effets')
    ws.set_row(25,26)
    wb.close()
    return stream.getvalue()


def main():
    rows=collect(read_live())
    result=render(*rows)
    assert len(result)<2_000_000
    with NamedTemporaryFile(dir=HERE,suffix='.tmp',delete=False) as temp:
        target=Path(temp.name)
    try:
        target.write_bytes(result)
        target.replace(OUT)
    finally:
        target.unlink(missing_ok=True)
    print(OUT.name,len(result),'bytes',*[len(r) for r in rows])


if __name__=='__main__':
    main()
