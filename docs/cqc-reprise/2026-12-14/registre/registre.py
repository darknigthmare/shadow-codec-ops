"""Audit animation data and build the French Versus register. See README.md."""
from collections import defaultdict
from datetime import datetime
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from tempfile import NamedTemporaryFile
import csv
import json
import mmap
import sys
from zipfile import ZipFile
from xml.etree import ElementTree as ET

import xlsxwriter
from xlsxwriter.utility import xl_col_to_name
from openpyxl import load_workbook

from sources import HERE
import bilan
import cimes
import eclat
import rythmes
import contacts
import poses as completed

RELEASE=datetime(2026,12,27)
OUT=HERE/'CQC-Animations-20261214.xlsx'
TERRAIN={('archive__paz','oc-alternate-sauvetage'),('archive__paz','oc-alternate-pilote'),
         ('archive__raiden_vr','oc-alternate-simulation')}
RELEVE={('core__meryl_mgs4','oc-survive-collection'),('core__ocelot','oc-survive-archive'),
        ('core__liquid_ocelot','oc-cyborg-archive')}
SIGNAL={('core__boss','oc-tuxedo-collection'),('core__snake','oc-tuxedo-archive'),
        ('core__fortune','oc-cyborg-collection'),('core__vamp','oc-survive-archive'),
        ('core__viper','oc-survive-archive'),('core__solid','oc-metalgear-collection')}
RELIEF={('core__snake_pw','oc-tuxedo-archive'),('core__kaz_pw','oc-cyborg-collection'),
        ('core__sam','oc-tuxedo-collection'),('core__armstrong','oc-survive-archive'),
        ('core__mistral','oc-tuxedo-archive'),('core__monsoon','oc-survive-archive'),
        ('core__raiden_mgs2','oc-survive-archive'),('core__solidus','oc-cyborg-archive'),
        ('core__wolf','oc-survive-collection')}
FENRIR=('pass19__fenrir_mgr','original')
RECONNECTED={('pass19__raptor_mgr','original'),('pass40__raiden_r00','original')}
BEASTS={(u,'mgs4-nextgen') for u in (
    'archive__crying_beauty','archive__laughing_beauty','archive__raging_beauty','archive__screaming_beauty',
    'core__crying_wolf','core__laughing_octopus','core__raging_raven','core__screaming_mantis')}
NEW_ART=BEASTS|{('oc__parallaxe','nextgen'),('core__venus','oc-nextgen-collection'),
                ('completion44__diamond_dogs_scout_44','oc-alternate-collection'),
                ('archive__xof_hospital_1984','original')}
DUAL_IDLE=BEASTS|{('oc__parallaxe','nextgen')}
SOMMET=NEW_ART|RECONNECTED|{FENRIR}
CIMES=cimes.CIMES
ASCENSION=cimes.ASCENSION
CRETE=cimes.CRETE
FRONT=cimes.FRONT
ELAN=cimes.ELAN
CAP=cimes.CAP
RIVE=cimes.RIVE
ARC=cimes.ARC
DELTA=cimes.DELTA
ONDE=cimes.ONDE
FLUX=cimes.FLUX
PRISME=cimes.PRISME
SILLAGE=cimes.SILLAGE
RESSAC=cimes.RESSAC
BALISE=cimes.BALISE
VIGIE=cimes.VIGIE
PHARE=cimes.PHARE
ESSOR=cimes.ESSOR
ENVOL=cimes.ENVOL
BASTION=cimes.BASTION
RELAIS=cimes.RELAIS
BINOME=cimes.BINOME
ESCALE=cimes.ESCALE
ESSAIM=cimes.ESSAIM
HORDE=cimes.HORDE
INSIGNE=cimes.INSIGNE
ARMATURE=cimes.ARMATURE
SOIREE=cimes.SOIREE
FURRY=cimes.FURRY
RETRO=cimes.RETRO
DITE=cimes.DITE
PRISME_EXTRAS={('archive__seth','official--original-archives')}
# Active poses in the order of the five special commands, then utility.
FLUX_COMMANDS=('special','specialDown','specialForward','specialBack','super','utility')
FLUX_ACTIVE={
    'core__bloody_brad':('attack','guard','attack','crouch','attack','guard'),
    'completion__dwarf_gekko_mgs4':('attack','guard','walk','walk','attack','guard'),
    'completion__mk2_mgs4':('attack','guard','crouch','walk','attack','guard'),
    'archive__raiden_rising_proto':('attack','attack','crouch','guard','attack','guard')}
ONDE_EXTRAS={('roster50__mei_mgs1','oc-survive-collection'),('core__snake_gb','oc-retro-collection'),
             ('core__fear','oc-survive-collection'),('core__cunningham','oc-metalgear-collection'),
             ('roster50__sunny_mgs4','official--original-archives'),('core__venom','golden-tiger'),
             ('core__venom','olive-drab-scarf'),('core__venom','splitter'),('core__venom','wetwork')}
CAP_EXTRAS={('core__snake_acid','official--original-archives'),('core__quiet','official--arrival-cloak')}
WITH_CATALOGUE=(CAP,RIVE,ARC,DELTA,ONDE,FLUX,PRISME,SILLAGE,RESSAC,BALISE,VIGIE,PHARE,ESSOR,ENVOL,BASTION,RELAIS,BINOME,ESCALE,ESSAIM,HORDE,INSIGNE,ARMATURE,SOIREE,FURRY,RETRO,DITE)
WITH_RECTANGLES=(CIMES,ASCENSION,CRETE,FRONT,ELAN,*WITH_CATALOGUE)
POSES=dict(idle='Repos',walk='Marche',guard='Garde',crouch='Accroupi',attack='Attaque',hit='Impact',ko='K.-O.',
           jump='Saut',roll='Roulade',punch='Poing',heavy='Fort',low='Bas',throw='Saisie',charge='Charge',
           parry='Parade',recover='Reprise',deploy='Déploiement',shoot='Tir',reload='Recharge',
           optic='Optique',blade='Lame',brace='Appui',stomp='Pas lourd')
MOVES=dict(light='Léger',heavy='Fort',low='Bas',throw='Saisie',special='Spécial',specialDown='Spécial bas',
           specialForward='Spécial avant',specialBack='Spécial arrière',super='Super',utility='Utilitaire')
SPECIALS={'special','specialDown','specialForward','specialBack','super'}


def command_reference(filename,expected,profiles):
    # Each batch since Vigie also records the preparation and recovery poses in order.
    # Historical exports only include the active pose and three durations.
    raw=(HERE/filename).read_bytes()
    assert sha256(raw).hexdigest()==expected
    rows=list(csv.reader(raw.decode().splitlines()))[1:]
    result={(uid,slot):(track,int(prep),int(active),int(recovery),*outer)
            for uid,slot,track,prep,active,recovery,*outer in rows}
    assert len(rows)==len(result) and result.keys()=={(uid,slot) for uid in profiles for slot in MOVES}
    return result


OPENING=TERRAIN|RELEVE|SIGNAL|RELIEF|NEW_ART|CIMES|ASCENSION|CRETE|FRONT
EARLY=ELAN|CAP|RIVE|ARC|DELTA|ONDE|FLUX
MEASURED=OPENING|cimes.PHASED
THREE_POSES=PRISME|SILLAGE|RESSAC|BALISE|VIGIE|PHARE|ESSOR|ENVOL|BASTION|RELAIS|BINOME|ESCALE|ESSAIM|HORDE|INSIGNE|ARMATURE|SOIREE|FURRY|RETRO|DITE
PHASE_COMMANDS=command_reference('commandes-prisme.csv',
    '410268403f097ca44c45dde2f362abde926bdba863da4410ecc98721a8f3c233',cimes.PRISME_PROFILES)
PHASE_COMMANDS.update(command_reference('commandes-sillage.csv',
    'e7796d1a48e89631b891072fb4f867a8ca47d7d6662b23ba518f3465a3f9b98a',cimes.SILLAGE_PROFILES))
PHASE_COMMANDS.update(command_reference('commandes-ressac.csv',
    '06d21f5e2ff2a1327559bc5314be3d32b9ca6fd5590d8ae79c6fc355977ffb10',cimes.RESSAC_PROFILES))
PHASE_COMMANDS.update(command_reference('commandes-balise.csv',
    '1e97bf29a208286231205ac19d06ef08cad5fb5a00dc6c0775cc702ea23fdf00',cimes.BALISE_PROFILES))
PHASE_COMMANDS.update(command_reference('commandes-vigie.csv',
    '920607032b4f495c09adb3b3c1e313c2a134867a6bb90380e78c0c2569fcecfd',cimes.VIGIE_PROFILES))
PHASE_COMMANDS.update(command_reference('commandes-phare.csv',
    'b001903aeef18e06f22c5920aa90d6b500e73bf1e93573042b83a2e7a25916eb',cimes.PHARE_PROFILES))
PHASE_COMMANDS.update(command_reference('commandes-essor.csv',
    '536d807e3e70c6b08600a0da3cf9face331da9d3b05db85be18760603d5dad1a',cimes.ESSOR_PROFILES))
PHASE_COMMANDS.update(command_reference('commandes-envol.csv',
    '81a9bebd8374ae255b66b5576530dbc259142b661b2bf2683fefef92e45056ff',cimes.ENVOL_PROFILES))
PHASE_COMMANDS.update(command_reference('commandes-bastion.csv',
    'b256d05152a0171a8173ecf2c72a59e34e10b271eba1b1d718eb205c7dadda25',cimes.BASTION_PROFILES))
PHASE_COMMANDS.update(command_reference('commandes-relais.csv',
    '5ddf179c225847823361d5bc450498e3689b311539d4236309711da3c27eab35',cimes.RELAIS_PROFILES))
PHASE_COMMANDS.update(command_reference('commandes-binome.csv',
    '9b39c13729f8a4fd56c8bc1d06029dd19184481b3d91df3097d677fe65965404',cimes.BINOME_PROFILES))
PHASE_COMMANDS.update(command_reference('commandes-escale.csv',
    '3a3f7ecedb053c4542a0a1ea6eef18efcbce6c102752b5a04e264c0fa537c63e',cimes.ESCALE_PROFILES))
PHASE_COMMANDS.update(command_reference('commandes-essaim.csv',
    '3c6f6f2ef641e7eb5395a148c8064b29da41650e02de4680e9a16a8dfb5518b1',cimes.ESSAIM_PROFILES))
PHASE_COMMANDS.update(command_reference('commandes-horde.csv',
    '4a047178a9f8f151c26842b076acbdf384893d2367994c67744bfdca0c64aa2d',{uid for uid,_ in HORDE}))
PHASE_COMMANDS.update(command_reference('commandes-insigne.csv',
    '0284749ab52d9ee874f53eb2de5dbf9fec448d7674f7fecb15309af387a8f1c7',{uid for uid,_ in INSIGNE}))
PHASE_COMMANDS.update(command_reference('commandes-armature.csv',
    '01c47b26f038abcf6a1af6cef3187cfd580dd5eb7f31f65e3e8b50dcc465e68c',{uid for uid,_ in ARMATURE}))
PHASE_COMMANDS.update(command_reference('commandes-soiree.csv',
    'e42d619491c93f13cf6dd37fb670058d0548ac125326192970b3e2b768e07331',{uid for uid,_ in SOIREE}))
PHASE_COMMANDS.update(command_reference('commandes-furry.csv',
    'e025543f302d92929f0ebf7c2c55343f1bb677087c52a4024b8b57da973f9e47',{uid for uid,_ in FURRY}))
PHASE_COMMANDS.update(command_reference('commandes-retro.csv',
    '513d59b64399fabeeb9dd2606f27ecf97cd903183a1d4f41ac56b496e3c57a22',{uid for uid,_ in RETRO}))
PHASE_COMMANDS.update(command_reference('commandes-dite.csv',
    'c41ef0cfdeebbf0ce018a88f556288210154fff16d3a1f45c8c0c41ea571a87e',cimes.DITE_PROFILES))
PARRIES={'archive__elisa','archive__eli','npc53__paz_phantom_tpp','archive__tretij',
         'core__runner_mg2','roster51__mantis_tts',
         'core__sam','core__raiden','core__liquid_ocelot','core__monsoon','core__raiden_mgs4','core__solidus','core__gene',
         'core__fox_mg2','core__null_mpo','core__olga_ninja','core__snake_mpo','core__fox','archive__raiden_rising_proto','roster50__miller_mg2'}
EVENTS=dict(selection='Sélection',retrait='Retrait',intro='Entrée',provocation='Provocation',victoire='Victoire',
            defaite='Défaite au temps',nul='Nul',ko='K.-O.',resultat='Résultat du vainqueur',final='Final du vainqueur')
CUES=dict(EVENTS,repos='Sortie perdant',auSol='Sortie K.-O.')
INSTRUCTIONS=dict(i='Repos',g='Garde',c='Accroupi',w='Pas',a='Contact',u='Utilitaire',h='Choc',k='Au sol')
MOTIFS=dict(eclair='Éclair',coeur='Cœur',oeil='Œil',etincelle='Étincelle',reseau='Réseau',echo='Écho')
BASIS={'R':'Trait du récit','E':'Extrapolation libre'}
BASE='Repos seul'
PARTS='Pièces'
MIXED='Corps et pièces'
MANY='Poses multiples'
MIRROR_D='Droite + reflet'
MIRROR_G='Gauche + reflet'
MIRROR_ACTIONS='Deux repos, actions en reflet'
MIRROR_IDLE='Repos en reflet, actions D et G'
YES='Oui'
NO='Non'
EM='—'
RIG='P'
PLAIN='D et G'
COUNTED=['direct','archives','differe']
PREVIOUS=HERE/'avant-531993f6.csv'
CHANGES=HERE/'ecarts-3cb5eeb0.csv'
PROJECTION=['UID','Identifiant de tenue','Support','Images','Hors repos','États sur 6','Rituels','Accès']


def projection(path,digest):
    """Portable projection of the Tenues tab for shallow and offline checkouts."""
    text=path.read_text(encoding='utf-8')
    assert sha256(text.encode()).hexdigest()==digest
    rows=csv.reader(text.splitlines())
    assert next(rows)==PROJECTION
    return {(uid,skin):(kind,int(total),int(active),int(states) if states else None,flag,access)
            for uid,skin,kind,total,active,states,flag,access in rows}


def previous():
    data=projection(PREVIOUS,'189338e70a6df992ec4b74282120ef5987456a47165c3b9efa3559eda8a5054b')
    assert len(data)==3437 and sum(row[4]==YES for row in data.values())==632
    assert sum(row[2]>0 and row[4]==NO for row in data.values())==74
    return data


def checkpoint():
    data=previous()
    updated=projection(CHANGES,'ee866ee9d6c622c71d6b9c790e8ada2ce064fc49b76dc722dfc1aea00962e3e3')
    assert len(updated)==75 and updated.keys()<=data.keys()
    assert all(data[key][4]==NO and record[4]==YES for key,record in updated.items())
    data.update(updated)
    assert len(data)==3437 and sum(row[4]==YES for row in data.values())==707
    return data


def signal():
    data=checkpoint()
    changes=projection(HERE/'ecarts-7cb8debf.csv','2e1b0ce0cc80d1f7b14259dd747997af1c81731a0d9f696237613cf09945c832')
    assert changes.keys()==SIGNAL
    for key,r in changes.items():
        assert data[key]==(BASE,1,0,0,NO,'Archive') and r==(MANY,7,6,6,YES,'Archive')
    data.update(changes)
    assert sum(r[4]==YES for r in data.values())==713
    return data


def relief():
    data=signal()
    changes=projection(HERE/'ecarts-935082f3.csv','3c0580465cec97b1a42c42d18c8d71828f39c7f4790fbdf2cabd3fe2a557decf')
    assert changes.keys()==RELIEF
    for key,r in changes.items():
        assert data[key]==(BASE,1,0,0,NO,'Archive') and r==(MANY,7,6,6,YES,'Archive')
    data.update(changes)
    assert sum(r[4]==YES for r in data.values())==722
    assert all(data[k][0]==BASE for k in NEW_ART)
    assert data[FENRIR]==(PARTS,0,0,None,NO,'Local')
    assert all(data[k]==(MANY,32,30,6,NO,'Local') for k in RECONNECTED)
    return data


def sommet():
    data=relief()
    changes=projection(HERE/'ecarts-de58a90d.csv','b628ac7b9ae442a7eaad3d68371ee1f2238a06ab18a4886eb9a50686f32af43d')
    assert changes.keys()==(SOMMET-{FENRIR})|completed.RESTORED
    assert all(r[3:5]==(6,YES) for r in changes.values())
    data.update(changes)
    assert sum(r[4]==YES for r in data.values())==736
    assert sum(r[0]==PARTS for r in data.values())==26
    for k in CIMES:
        assert data[k]==(BASE,len(cimes.IDLES[k]),0,0,NO,'Local' if k in cimes.PAIRED else 'Archive')
    return data


def before_ascension():
    data=sommet()
    changes=projection(HERE/'ecarts-d9a49547.csv','9c4a11763717b6fa07afa1d59741df9ba689545788c129567de8af9f0b998a65')
    assert changes.keys()==CIMES
    for key,record in changes.items():
        assert record==(MANY,6+data[key][1],6,6,YES,data[key][5])
    data.update(changes)
    assert sum(r[4]==YES for r in data.values())==749
    for k in ASCENSION:
        assert data[k]==(BASE,len(cimes.IDLES[k]),0,0,NO,'Local' if k in cimes.PAIRED else 'Archive')
    return data


def before_crete():
    data=before_ascension()
    changes=projection(HERE/'ecarts-738f070a.csv','5639ffd5b6d05f707ac9f8e792593a92825a0533adce2b8f53faa04d526dd3e9')
    assert changes.keys()==ASCENSION
    for key,record in changes.items():
        assert record==(MANY,6+data[key][1],6,6,YES,data[key][5])
    data.update(changes)
    assert sum(r[4]==YES for r in data.values())==779
    for k in CRETE:
        assert data[k]==(BASE,len(cimes.IDLES[k]),0,0,NO,'Local' if k in cimes.PAIRED else 'Archive')
    return data


def before_idle():
    data=before_crete()
    for key in CRETE:
        old=data[key]
        data[key]=(MANY,old[1]+6,6,6,YES,old[5])
    assert sum(r[4]==YES for r in data.values())==804
    return data


def before_front():
    data=before_idle()
    data.update(dict.fromkeys(bilan.ADDITIONS,(BASE,1,0,0,NO,'Archive')))
    assert len(data)==3440 and FRONT<=data.keys()
    for key in FRONT:
        assert data[key]==(BASE,len(cimes.IDLES[key]),0,0,NO,'Local' if key in cimes.PAIRED else 'Archive')
    return data


def before_elan():
    data=before_front()
    for key in FRONT:
        old=data[key]
        data[key]=(MANY,old[1]+6,6,6,YES,old[5])
    assert sum(r[4]==YES for r in data.values())==853
    for key in ELAN:
        assert data[key]==(BASE,len(cimes.IDLES[key]),0,0,NO,'Local' if key in cimes.PAIRED else 'Archive')
    return data


def before_cap():
    data=before_elan()
    for key in ELAN:
        old=data[key]
        added=6*len(cimes.paths(key))
        data[key]=(MANY,old[1]+added,added,6,YES,old[5])
    assert sum(r[4]==YES for r in data.values())==908
    for key in CAP:
        assert data[key]==(BASE,len(cimes.IDLES[key]),0,0,NO,'Local' if key in cimes.PAIRED else 'Archive')
    return data


def before_rive():
    data=before_cap()
    for key in CAP:
        old=data[key]
        data[key]=(MANY,old[1]+6,6,6,YES,old[5])
    assert sum(r[4]==YES for r in data.values())==941
    for key in RIVE:
        assert data[key]==(BASE,1,0,0,NO,'Archive')
    return data


def before_arc():
    data=before_rive()
    for key in RIVE:
        old=data[key]
        data[key]=(MANY,old[1]+6,6,6,YES,old[5])
    assert sum(r[4]==YES for r in data.values())==971
    for key in ARC:
        assert data[key]==(BASE,len(cimes.IDLES[key]),0,0,NO,'Local' if key in cimes.PAIRED else 'Archive')
    return data


def before_delta():
    data=before_arc()
    for key in ARC:
        old=data[key]
        data[key]=(MANY,old[1]+6,6,6,YES,old[5])
    assert sum(r[4]==YES for r in data.values())==1001
    for key in DELTA:
        assert data[key]==(BASE,len(cimes.IDLES[key]),0,0,NO,'Local' if key in cimes.PAIRED else 'Archive')
    return data


def before_onde():
    data=before_delta()
    for key in DELTA:
        old=data[key]
        data[key]=(MANY,old[1]+6,6,6,YES,old[5])
    assert sum(r[4]==YES for r in data.values())==1081
    for key in ONDE:
        assert data[key]==(BASE,len(cimes.IDLES[key]),0,0,NO,'Local' if key in cimes.PAIRED else 'Archive')
    return data


def before_flux():
    data=before_onde()
    for key in ONDE:
        old=data[key]
        data[key]=(MANY,old[1]+6,6,6,YES,old[5])
    assert sum(r[4]==YES for r in data.values())==1187
    for key in FLUX:
        assert data[key]==(BASE,1,0,0,NO,'Archive')
    return data


def before_eclat():
    data=before_flux()
    for key in FLUX:
        old=data[key]
        data[key]=(MANY,old[1]+6,6,6,YES,old[5])
    assert sum(r[4]==YES for r in data.values())==1207
    return data


def before_prisme():
    data=before_eclat()
    for key in eclat.KEYS:
        old=data[key]
        assert old[2:5]==(6,6,YES)
        data[key]=(MANY,old[1]+6,12,6,YES,old[5])
    assert sum(r[4]==YES for r in data.values())==1207
    for key in PRISME:
        assert data[key]==(BASE,1,0,0,NO,'Archive')
    return data


def add_archived_poses(data,completed,expected,pending):
    for key in completed:
        old=data[key]
        data[key]=(MANY,old[1]+6,6,6,YES,old[5])
    assert sum(r[4]==YES for r in data.values())==expected
    for key in pending:
        assert data[key]==(BASE,len(cimes.IDLES[key]),0,0,NO,'Local' if key in cimes.PAIRED else 'Archive')
    return data


def before_sillage():
    return add_archived_poses(before_prisme(),PRISME,1327,SILLAGE)


def before_ressac():
    return add_archived_poses(before_sillage(),SILLAGE,1339,RESSAC)


def before_balise():
    return add_archived_poses(before_ressac(),RESSAC,1351,BALISE)


def before_vigie():
    return add_archived_poses(before_balise(),BALISE,1375,VIGIE)


def before_phare():
    return add_archived_poses(before_vigie(),VIGIE,1423,PHARE)


def before_essor():
    return add_archived_poses(before_phare(),PHARE,1489,ESSOR)


def before_envol():
    return add_archived_poses(before_essor(),ESSOR,1539,ENVOL)


def before_bastion():
    return add_archived_poses(before_envol(),ENVOL,1644,BASTION)


def before_relais():
    return add_archived_poses(before_bastion(),BASTION,1671,RELAIS)


def before_binome():
    return add_archived_poses(before_relais(),RELAIS,1703,BINOME)


def before_escale():
    return add_archived_poses(before_binome(),BINOME,1721,ESCALE)


def before_essaim():
    return add_archived_poses(before_escale(),ESCALE,1769,ESSAIM)


def before_horde():
    return add_archived_poses(before_essaim(),ESSAIM,1895,HORDE)


def before_insigne():
    return add_archived_poses(before_horde(),HORDE,2085,INSIGNE)


def before_armature():
    return add_archived_poses(before_insigne(),INSIGNE,2287,ARMATURE)


def before_soiree():
    return add_archived_poses(before_armature(),ARMATURE,2477,SOIREE)


def before_furry():
    return add_archived_poses(before_soiree(),SOIREE,2668,FURRY)


def before_retro():
    return add_archived_poses(before_furry(),FURRY,2857,RETRO)


def before_dite():
    return add_archived_poses(before_retro(),RETRO,3044,DITE)


def before_rythmes():
    return add_archived_poses(before_dite(),DITE,3414,set())


def check_previous(filename):
    """Compare the tracked projection directly with the preceding workbook."""
    data=Path(filename).read_bytes()
    inputs={
        'f2d55e9fffc1f60cc01b3626adb40444c0ba485312dab85136174e7048d1e642':previous,
        '449c2783ba47096908524c3b8839e0cd792eeedb395444dbebd91000371cc4af':checkpoint,
        '452bfb9922e1c1997143ec0200201860aba80367a53c892be4207b991d5d5a74':signal,
        '083d3525c8cc198f929fcc4cec2faab785d4ac7ec5641594ad858f5593dd72fc':relief,
        '592dcefcff8f33b0cd3a678ae2c592d7b5589ef5e269051eb097a0a33e22f13d':sommet,
        'd049dece668aed5a112c24a297dc0055d3dc84c79eb0fa8c6ecd68add95cae35':before_ascension,
        '88dc9dd505d786fa632a30f25eebd8d04738f27aeebc1fe95931cd1fc102fc85':before_crete,
        '2fc4115c1a81d561c6eb1ea7b303e79dbd111f7cdb26a950ebefae169fc237ce':before_idle,
        'b043d3cf766e1ece2f8a51ce40921c374c0f1243060a72cf52c2c799ecf5e36f':before_front,
        '88b49e0161c3b0c3fab54c9dd66c918503169fb043e6ee729c2022f6569799cb':before_elan,
        'b173436cc2184c685c55f146d07f47c090b95b7f5d4f3a76ec93768017ca0157':before_cap,
        '2c6128e6caf584cbc57bdd17e37d33d73016304d4f00fc654cff897054d8c9f1':before_rive,
        'cd62aa46b5ced2a13061f896f418f826bc927401a37c9493ee03b972f181546d':before_arc,
        'bc3458f60dcca99c87b165cddb887c74677df042b348cee798d907dd020474bd':before_delta,
        '16feca6c91bda224191bff2e3382c4284892c6ebfcf4d2e93454b3597b3ac990':before_onde,
        '1fcc9c96ba60be00c4d145f17b29dee031cbb7f56b5b6d9e1bb2f6eb872cc65a':before_flux,
        '802b8c60f563ebc2d9e19b99aff187501eec3b3897fbc59b286b27721b651153':before_eclat,
        'c405231d12e15480d3ca562bbd7300e9462ed61c43c7a863ba91630db26c52c7':before_prisme,
        '65ad52498b9d7066027fbacac4fc36fa225d08edbeefa1640c7bc1f9148bec90':before_sillage,
        '323da8a38499f602578104470f1cbf305937e5926ad46112c83343c4226177e7':before_ressac,
        'fe0646521d7b5ae6837540f3ee41f66ce49fb53cf856639777f1a4f352193dc3':before_balise,
        '36a103e7d2e63711bc985eedfa26875f6a6db9be975c234a022216b8f4ea5efe':before_vigie,
        '4ecbe1f3a3d578d291f3ea49e02ab06ca18ff68d2f7d225ae3e3b08dcfa9524d':before_phare,
        'f946ed2ab7c4f8e53a5dd8792ffe90f8978c5b6d6e4a009d51662551b9ebe72a':before_essor,
        '5ca5213b9bd16ce9d233b552854b62be05799b07f2bb97f74381eef316ffaf1d':before_envol,
        'd5a5916299730c8da0c35a99ff8456de6b0c1478cbf8623c09a3ce4d512ea5bc':before_bastion,
        '4630f4c3a5d36d16cd4ca45febdb9a16e62d7ab3742f2297be5c0f5b797ad188':before_relais,
        'a4c6a3d2c1c733ccd8e84dbd1269d629459b73f77f6900d44de7ba1796ef780c':before_binome,
        '8712508f79e16bcf79a2fcf25c59ea3856ea0104b30df9170d682f608f76ca81':before_escale,
        '0eb99da7952526598f69bc6b40ae03496f2719e2490fc81cdf7814e8c6d2d9bd':before_essaim,
        '57357a3a6813f04126efa0bb8d984b99b3472c99dd78e1c9593de8cfd4c29488':before_horde,
        '100afd9007abd68db057542fe5256fd89202e643f5ca68aae228bc6c571930de':before_insigne,
        '4c24f92846b245906fb771b630d4cb30db8af612666ed9ad7e7b3e79612cdbc1':before_armature,
        'f81b333be8def84ff9345e6fbf15459312cb410f4e6eb9ee78ba30d2d2b58bfb':before_soiree,
        '315ed9428f179c97fe6042eaee1286afc3d4f2b8399cf0840ccbee3e168d2adc':before_furry,
        '0db04289f76887eac1f970c79130b8de9c5e9a24aee5b92fa83aeb256f8ba21a':before_retro,
        'd4540a26df0c58a0a9a9ec79c6ef0017e0df73046e9cc49a4e26454807c60738':before_dite,
        '54dd114d1fb91e57ef96aa6745d56af09953bdd87f59c7d835fa1f2f9cffa7df':before_rythmes,
        '9be3cf05782f98c40f3d7f10041fec88948388b13c2b5f667be5e63d461135a4':before_rythmes,
    }
    stage=inputs[sha256(data).hexdigest()]
    ref=stage()
    book=load_workbook(BytesIO(data),read_only=True,data_only=True)
    rows=book['Tenues'].iter_rows(min_row=3,values_only=True)
    def fields(row):
        return [row[i] for i in (13,14,3,5,7,8,11,12)]
    assert fields(next(rows))==PROJECTION
    if bilan.ADDITIONS<=ref.keys():
        # The three new IDs were inserted into the sorted roster, not appended.
        checked=list(map(fields,rows))
        assert len(checked)==len(ref) and {tuple(r[:2]):tuple(r[2:]) for r in checked}==ref
    else:
        for (key,record),row in zip(ref.items(),rows,strict=True):
            assert fields(row)==[*key,*record]
    if stage not in (previous,checkpoint):
        assert {r[-2:] for r in book['Pièces'].iter_rows(min_row=4,values_only=True)
                if r[4]==YES and r[3]==NO}=={k for k,v in ref.items()
                if v[0]==PARTS and (stage not in (signal,relief) or k!=FENRIR)}
    book.close()
    print(len(ref),'apparences de référence vérifiées')


def compare(wardrobe,options):
    before=previous()
    assert before.keys()<={o['key'] for o in options},'Une tenue de référence a disparu'
    changes=[]
    for row,o in zip(wardrobe,options,strict=True):
        current=tuple(row[i] for i in (3,5,7,8,11,12))
        old=before.get(o['key'])
        if old is None:
            reason='Nouvelle option'
            old=(EM,None,None,None,EM,EM)
        elif old[2] and old[4]==NO:
            if old[0]==MIXED:
                reason='Corps et pièces'
            elif old[3]==4:
                reason='Sans impact ni K.-O.'
            else:
                reason='Planche non admise'
        elif old==current:
            continue
        else:
            reason=old[0]
        assert old[4]!=YES or o['eligible'],o['key']
        multi=sum(bool(v) and min(v)>=2 for v in o['counts'].values())
        paired=[value for pair in zip(old,current,strict=True) for value in pair]
        changes.append(row[:3]+[reason]+paired+[multi]+row[-2:])
    return changes


# Keep the previous lot intact. The two revised sheets replace one state
# each, with no change in the number of drawings or in their use by moves.
REVISIONS={
    ('roster50__cecile_pw','oc-metalgear-archive'):
        ('ko','fdbb0b6185833a0cabe7a4f56dd89238d2c78594640225efb24e761f6e16ca05'),
    ('roster50__strangelove_pw','oc-metalgear-archive'):
        ('walk','bf09bdea290b257626c30b414a49e1cc7ebcee312233924035a9cbd7ac76e51e'),
}


def recent(wardrobe,options,sheets,before,scope,previous_groups):
    """Keep the per-sheet evidence for each delivery separate from the cumulative history."""
    assert before.keys()|bilan.ADDITIONS=={o['key'] for o in options}
    changes=[]
    for row,o in zip(wardrobe,options,strict=True):
        if o['key'] not in scope:
            continue
        old=before[o['key']]
        if old==tuple(row[i] for i in (3,5,7,8,11,12)) and not (o['key']==FENRIR and o['articulated']):
            continue
        counts=[pair(o['counts'][cue]) if o['counts'][cue] else EM for cue in EVENTS]
        multi=sum(bool(v) and min(v)>=2 for v in o['counts'].values())
        status=[]
        proof=sheets[o['key']]
        if scope==SOMMET:
            method=('Consignes articulées' if o['key']==FENRIR else
                    'Planche déjà présente' if o['key'] in RECONNECTED else 'Nouveaux dessins')
            status=[method,YES if o['articulated'] else NO]
        elif scope in WITH_RECTANGLES:
            source='Nouveaux dessins'
            if scope in WITH_CATALOGUE:
                source='Hors P50' if o['key'] in CAP_EXTRAS|ONDE_EXTRAS|PRISME_EXTRAS|cimes.ESSOR_EXTRAS|cimes.ENVOL_EXTRAS|cimes.BASTION_EXTRAS|cimes.RELAIS_EXTRAS|cimes.BINOME_EXTRAS|cimes.HORDE_EXTRAS|cimes.INSIGNE_EXTRAS|cimes.ARMATURE_EXTRAS|cimes.SOIREE_EXTRAS|cimes.FURRY_EXTRAS|cimes.RETRO_EXTRAS|cimes.DITE_EXTRAS else 'P50'
            if scope==ELAN:
                source='Rising' if o['key'] in cimes.RISING else 'Élan'
            status=[source,NO,proof[4]]
            proof=proof[:4]
        if scope==PRISME and o['key'] in REVISIONS:
            proof[3]=REVISIONS[o['key']][1]
        # The coverage delivery predates the six dedicated frames in Éclat.
        extra=6 if o['key'] in eclat.KEYS else 0
        groups=7 if extra else previous_groups.get(o['key'],o['groups'])
        changes.append(row[:3]+[old[1],o['total']-extra,o['other']-old[2]-extra,o['directions'],
                        old[4],row[11],o['coverage'],o['used'],groups,multi]+counts+proof+status+row[-2:])
    return changes


def evidence(key,dirs,frames,resources):
    """Only images actually present in this option, including asymmetric sources."""
    if key==FENRIR:
        assert not dirs
        return [EM]*4
    root=(HERE.parents[3]/'public/cqc').resolve()
    def files(rest):
        paths={}
        for face in dirs:
            if not face:
                continue
            for name,indices in face['actions'].items():
                if (name=='idle')!=rest:
                    continue
                for i in indices:
                    filename,expected=frames[i][:2]
                    if filename not in paths:
                        path=(root/filename).resolve()
                        assert root in path.parents and path.suffix=='.png'
                        paths[filename]=sha256(path.read_bytes()).hexdigest()
                    assert paths[filename] in resources
                    assert not expected or paths[filename]==expected
        assert paths,key
        return ['\n'.join(paths),'\n'.join(paths.values())]
    return files(True)+files(False)


def views(record,keys,durations):
    """One observation per real face. Mirrored renders do not provide an extra drawing."""
    output=[]
    for side,d in enumerate(record.get('dirs',[])):
        if not d or record['mirror'] and (1,-1)[side]!=record['source']:
            continue
        def ids(cells):
            assert all(0<=i<len(keys) for i in cells),record['uid']
            return frozenset(min(keys[i]) for i in cells)
        assert set(d['actions'])<=set(POSES)
        assert set(d['moves'])==set(MOVES)
        assert set(d['cues'])==(set(CUES) if d['eligible'] else set())
        base=ids(d['actions']['idle'])
        common=frozenset().union(*(ids(cells) for cells in d['actions'].values()))
        techniques=ids(d.get('techniques',{}).values())
        assert common.isdisjoint(techniques)
        assert len(techniques)==(6 if (record['uid'],record['id']) in eclat.KEYS else 0)
        all_tiles=common | techniques
        raw_states={a:ids(cells) for a,cells in d['actions'].items()}
        raw_moves={a:ids(cells) for a,cells in d['moves'].items()}
        states={a:cells-(base if a!='idle' else set()) for a,cells in raw_states.items()}
        moves={a:cells-base for a,cells in raw_moves.items()}
        rest_states={a for a,v in raw_states.items() if a!='idle' and v&base}
        rest_moves={a for a,v in raw_moves.items() if v&base}
        cues={cue:ids(cells) for cue,cells in d['cues'].items()}
        for cue,tiles in cues.items():
            assert len(tiles)<=d['sampled'][cue]<=durations[cue],(record['uid'],cue)
            assert bool(tiles)==bool(d['groups'][cue])
            assert set(d['groups'][cue])<=set(d['actions'])
        assert all(v<=all_tiles for v in (*moves.values(),*cues.values()))
        output.append(dict(all=all_tiles,base=base,states=states,moves=moves,cues=cues,groups=d['groups'],
                           rest_states=rest_states,rest_moves=rest_moves))
    return output


def pair(values):
    if not values:
        return RIG
    return values[0] if len(set(values))==1 else ' / '.join(map(str,values))


def poses(faces):
    for state in POSES:
        counts=[]
        for face in faces:
            cells=face['states'].get(state)
            counts.append(EM if cells is None else count_cells(cells,state in face['rest_states']))
        yield pair(counts)


def count_cells(cells,uses_idle):
    if not cells:
        return 'R'
    return str(len(cells))+' + R' if uses_idle else len(cells)


def commands(faces):
    if not faces:
        return [RIG]*len(MOVES),None,None,None
    labels=[]
    groups={}
    repeats=0
    for command in MOVES:
        sequence=tuple(face['moves'][command] for face in faces)
        if not any(sequence):
            labels.append('R')
            repeats+=1
            continue
        key=groups.setdefault(sequence,chr(65+len(groups)))
        # A letter is shared only if all non-idle bitmaps coincide on both sides.
        labels.append(key+' · '+str(pair([count_cells(v,command in face['rest_moves'])
                                        for v,face in zip(sequence,faces,strict=True)])))
    return labels,len(groups),len(MOVES)-repeats,repeats


def phases(key,dirs):
    """Read the selected frame at each tick, including the reflected view."""
    def describe(face,command):
        tracks={i:track for track in ('idle',*cimes.TRACKS) for i in face['actions'][track]}
        assert len(tracks)==7 and set(face['phases'])==set(MOVES),key
        windows=face['phases'][command]
        dedicated=key in eclat.KEYS and command in eclat.SLOTS
        if dedicated:
            eclat.validate(key,command,face,tracks,windows)
        names=[]
        cells=set()
        duration=0
        for phase in ('startup','active','recovery'):
            runs=windows[phase]
            assert runs or phase!='active',(key,command)
            assert all(i in tracks and ticks>0 for i,ticks in runs)
            assert all(a[0]!=b[0] for a,b in zip(runs,runs[1:]))
            cells.update(i for i,_ in runs)
            duration+=sum(ticks for _,ticks in runs)
            names.append(' → '.join(f'{POSES[tracks[i]]} · {ticks}' for i,ticks in runs) or EM)
        if dedicated:
            label='Parade' if command=='specialBack' else 'Attaque'
            names[1]=f"{label} dédiée · {windows['active'][0][1]}"
        assert cells==set(face['moves'][command]),(key,command)
        poses={tracks[i] for i in cells}
        assert all(len(runs)==1 for runs in windows.values()),(key,command,names)
        assert len(poses)==3 and 'idle' not in poses,(key,command,names)
        active=tracks[windows['active'][0][0]]
        assert active==face['nominalMap'][command],(key,command,names)
        if key in THREE_POSES:
            measured=(active,*(windows[phase][0][1] for phase in ('startup','active','recovery')))
            assert measured==PHASE_COMMANDS[key[0],command][:4],(key,command,measured)
            assert poses<={'guard','crouch','walk','attack'},(key,command,names)
        if (command in SPECIALS or command=='utility') and key in ONDE and key[0]=='roster50__sunny_mgs4':
            assert poses=={'guard','walk','crouch'},(key,command,names)
        if command=='specialBack' and key[0] in PARRIES:
            assert poses=={'guard','walk','crouch'},(key,command,names)
            assert tracks[windows['active'][0][0]]=='guard',(key,command,names)
        if command=='utility':
            assert active==face['nominalUtility'],(key,command,names)
            if key in ONDE:
                expected='crouch' if key[0] in ('core__venus','archive__crying_beauty') else 'guard'
                assert active==expected,(key,command,names)
        if key in FLUX and command in FLUX_COMMANDS:
            expected=FLUX_ACTIVE[key[0]][FLUX_COMMANDS.index(command)]
            assert face['nominalMap'][command]==expected,(key,command,names,expected)
        return [*names,len(poses-{'idle'}),YES if 'idle' in poses else NO,duration]
    assert len(dirs)==2 and all(dirs),key
    for command,label in MOVES.items():
        right,left=(describe(face,command) for face in dirs)
        assert right==left,(key,command,right,left)
        yield [label,*right,command,*key]


def ritual(faces):
    def show(cue,face):
        if not face['cues'].get(cue):
            return EM
        route=' → '.join(POSES[a] for a in face['groups'][cue])
        return route+' · '+str(len(face['cues'][cue]))
    return [pair([show(cue,f) for f in faces]) for cue in CUES]


def merged_tracks(faces,steps):
    """Count track changes independently of how many different tiles a track contributes."""
    notices=[]
    for (cue,label),beats in zip(EVENTS.items(),steps,strict=True):
        sides=[len(f['groups'][cue])<len(beats) for f in faces]
        if any(sides):
            detail='' if all(sides) else (' (droite)' if sides[0] else ' (gauche)')
            notices.append(label+detail)
    return ' · '.join(notices) or EM


def score(row,scores,durations):
    uid=row['uid']
    record=scores[uid]
    source,motif,intention,encoded=record['sheet']
    words=encoded.split(' ')
    assert len(words)==len(EVENTS)==len(record['steps'])
    assert source in BASIS and motif and 40<=len(intention)<=155,uid
    partitions=[]
    for key,word,beats in zip(EVENTS,words,record['steps'],strict=True):
        assert 2<=len(word)<=6 and len(set(word.lower()))>1,(uid,key)
        weights=[5 if token.isupper() else 2 for token in word]
        total=sum(weights)
        start=0
        labels=[]
        for i,(token,beat) in enumerate(zip(word,beats,strict=True)):
            # Compare with the engine's positive half-up rounding, including exact ties.
            end=(2*durations[key]*sum(weights[:i+1])+total)//(2*total)
            assert beat==[start,end,token.lower()] and start<end,(uid,key,token,beat)
            labels.append(f'{INSTRUCTIONS[token.lower()]} ({end-start})')
            start=end
        assert start==durations[key]
        partitions.append(' → '.join(labels))
    channels=[]
    if row['eligible']:
        channels.append('corps')
    if row['articulated']:
        channels.append('pièces')
    channels.append('motif')
    detail=' + '.join(channels).capitalize() if len(channels)>1 else 'Motif seul'
    return [row['name'],row['ep'],BASIS[source],MOTIFS.get(motif,motif.capitalize()),intention,detail]+partitions+[encoded,uid]


def build(cache):
    previous=rythmes.baseline(MOVES)
    timelines=[]
    resources,controls,all_rgba=set(),None,set()
    neutral_groups={name:set() for name in cimes.SERIES}
    options=[]
    sheets={}
    manifest=techniques=None
    scores=durations=None
    for kind in COUNTED:
        # Polygon coordinates have already been checked by pixels.py. Skip the
        # large frame array when reading the summary and match every cell ID.
        with (cache/(kind+'.json')).open('rb') as fp, mmap.mmap(fp.fileno(),0,access=mmap.ACCESS_READ) as raw:
            fingerprint=sha256(raw).hexdigest()
            start,end=raw.find(b',"frames":['),raw.rfind(b',"errors":[')
            assert 0<start<end
            data=json.loads(raw[:start]+raw[end:])
            if kind in ('direct','archives'):
                frames=json.loads(raw[start+len(b',"frames":'):end])
        pixels=json.loads((cache/(kind+'-pixels.json')).read_text())
        assert pixels['catalogue']==fingerprint,f'Les pixels ne correspondent plus au relevé {kind}.'
        assert not data['errors'],data['errors'][:2]
        keys=pixels['keys']
        seen={i for row in data['rows'] for face in row.get('dirs',[]) if face
              for cells in face['actions'].values() for i in cells}
        seen.update(i for row in data['rows'] for face in row.get('dirs',[]) if face
                    for i in face.get('techniques',{}).values())
        assert seen==set(range(len(keys)))
        resources.update(pixels['sources'])
        if controls is None:
            controls=set(tuple(v) for v in data['all'])
            scores,durations=data['scores'],data['durations']
            assert set(durations)==set(CUES)
        assert data['scores']==scores and data['durations']==durations
        assert controls==set(tuple(v) for v in data['all'])
        if kind in ('direct','archives'):
            current={}
            for group,reference in cimes.SERIES.items():
                rows={(x['uid'],x['id']):x for x in data[group]}
                assert len(data[group])==len(rows) and rows.keys()==reference.keys(),group
                current.update(rows)
            assert manifest is None or current==manifest
            manifest=current
            pages={(x['uid'],x['id']):x['sheet'] for x in data['eclat']}
            assert len(data['eclat'])==len(pages) and pages.keys()==eclat.KEYS
            assert all(x['sourceSHA256']==manifest[x['uid'],x['id']]['sheet']['sha256'] for x in data['eclat'])
            assert techniques is None or techniques==pages
            techniques=pages
        for record in data['rows']:
            assert record['type']==kind
            key=record['uid'],record['id']
            dirs=record.get('dirs',[])
            if key in previous:
                timelines.extend(contacts.measure(key,dirs,previous[key][1],MOVES))
            distinct=views(record,keys,durations)
            assert len(distinct)==(1 if record.get('mirror') else 2 if dirs else 0)
            if not dirs:
                assert record.get('rig') and record['composite']
            all_images=set().union(*(d['all'] for d in distinct))
            all_rgba.update(all_images)
            neutral=set().union(*(d['base'] for d in distinct))
            other=all_images-neutral
            if not dirs:
                directions=EM
                medium=PARTS
            else:
                if key in cimes.RISING:
                    assert record.get('independentActions') and not record['mirror'],key
                    assert len(other)==12 and len(neutral)==len(cimes.IDLES[key]),key
                    assert distinct[0]['all'] & distinct[1]['all']==(set() if key in cimes.PAIRED else neutral),key
                    directions=PLAIN if key in cimes.PAIRED else MIRROR_IDLE
                elif record['mirror']:
                    directions=MIRROR_D if record['source']==1 else MIRROR_G
                elif record.get('mirroredActions'):
                    assert key in DUAL_IDLE|cimes.PAIRED and len(neutral)==2,key
                    assert len(other)==(12 if key in eclat.KEYS else 6),key
                    assert distinct[0]['base'].isdisjoint(distinct[1]['base'])
                    for state in list(POSES)[1:7]:
                        assert distinct[0]['states'][state]==distinct[1]['states'][state],(key,state)
                    directions=MIRROR_ACTIONS
                elif distinct[0]['all']==distinct[1]['all']:
                    directions='D et G identiques ou reflets'
                elif distinct[0]['all'] & distinct[1]['all']:
                    directions='D et G en partie communes'
                else:
                    directions=PLAIN
                medium=MIXED if record['composite'] or record.get('parts') else MANY if other else BASE
            drawn=bool(other)
            if key in TERRAIN|RELEVE|SIGNAL|RELIEF:
                assert directions==MIRROR_D and len(other)==6 and len(neutral)==1,key
                assert set(distinct[0]['states'])=={'idle','walk','guard','crouch','attack','hit','ko'}
            if key in SIGNAL|RELIEF:
                assert kind=='archives' and dirs[0]['sampled']==durations,key
                actions=dirs[0]['actions']
                assert all(len(cells)==1 for cells in actions.values())
                idle=frames[actions['idle'][0]]
                sources={tuple(frames[cells[0]][:2]) for action,cells in actions.items() if action!='idle'}
                assert len(sources)==1,key
                page,digest=sources.pop()
                assert page!=idle[0] and {idle[1],digest}<=resources,key
                sheets[key]=[idle[0],idle[1],page,digest]
            if key in SOMMET:
                assert kind!='differe'
                if key in NEW_ART and kind=='direct':
                    assert record.get('nativeIdle') and bool(record.get('mirroredActions'))==(key in DUAL_IDLE),key
                sheets[key]=evidence(key,dirs,frames,resources)
            if key in cimes.IDLES:
                assert record.get('nativeIdle'),key
                group=cimes.SERIES_FOR[key]
                neutral_groups[group].update(neutral)
                if key in cimes.RISING:
                    assert kind==('direct' if key in cimes.PAIRED else 'archives'),key
                elif key in cimes.PAIRED:
                    assert kind=='direct' and record.get('mirroredActions'),key
                else:
                    assert kind=='archives' and record['mirror'] and record['source']==(-1 if key in cimes.LEFT_IDLE else 1),key
                sheets[key]=cimes.evidence(key,dirs,frames,manifest,durations,resources)
            if key in eclat.KEYS:
                assert len(other)==12,key
                eclat.evidence(key,dirs,frames,techniques,resources)
            if key in completed.RESTORED:
                assert kind=='direct'
                sheets[key]=completed.collect(key,dirs,frames,resources)
            if key in completed.UTILITY:
                sheets[key]=completed.utility(key,dirs,resources,keys)
            labels,groups,used,reused=commands(distinct)
            valid=[f for f in distinct if f['cues']]
            if valid:
                assert len(valid)==len(distinct),key
                assert all(set(f['cues'])==set(CUES) for f in valid)
                assert all(f['moves'][command] for f in valid for command in MOVES),key
            state_list=list(poses(distinct))
            coverage=sum(all(face['states'].get(key) for face in distinct) for key in list(POSES)[1:7])
            options.append(dict(uid=record['uid'],id=record['id'],key=key,kind=kind,
                                name=record['name'],ep=record['ep'],label=record['label'] or record['id'],
                                medium=medium,mirror=record.get('mirror',False) or directions in (MIRROR_ACTIONS,MIRROR_IDLE),directions=directions,
                                composite=record['composite'],articulated=False,
                                total=len(all_images),rest=len(neutral),drawn=drawn,other=len(other),
                                groups=groups,used=used,reused=reused,labels=labels,states=state_list,
                                coverage=coverage if distinct else None,
                                minimum=[min(len(f['moves'][slot]) for f in distinct) for slot in MOVES] if distinct else [],
                                rituals=ritual(valid) if valid else [],eligible=bool(valid),
                                counts={cue:tuple(len(f['cues'][cue]) for f in valid) for cue in EVENTS},
                                merged=merged_tracks(valid,scores[record['uid']]['steps']),
                                phases=list(phases(key,dirs)) if key in MEASURED else [],
                                images=frozenset(all_images)))
    contacts.verify(timelines)
    assert len(options)==len(controls)==len({o['key'] for o in options})
    # New resting poses must be new visible drawings, even after horizontal reversal.
    poses_added={o['key']:o for o in options if o['key'] in bilan.ADDITIONS}
    assert poses_added.keys()==bilan.ADDITIONS
    additions=set()
    for key,o in poses_added.items():
        assert o['kind']=='archives' and o['directions']==MIRROR_D and o['rest']==1,key
        assert key in ELAN|RELAIS
        assert o['medium']==MANY and o['total']==7 and o['used']==10 and o['eligible'],key
        additions.update(o['images'])
    assert len(additions)==sum(o['total'] for o in poses_added.values())
    assert all(o['images'].isdisjoint(additions) for o in options if o['key'] not in poses_added)
    for name,group in cimes.SERIES.items():
        if name=='dite':
            # These two pre-existing pairs share the exact same resting pixels only.
            for skin,file,rect in (
                ('oc-survive-archive','oc-137.png',[456,673,193,330]),
                ('oc-cyborg-archive','oc-138.png',[781,1004,171,329])):
                a=group['completion__augustine_eguabon',skin]
                b=group['roster51__general_gb',skin]
                assert a==b and len(a)==1 and a[0][0]=='assets/wardrobe-archive/'+file and a[0][2]==rect
            assert len(neutral_groups[name])==sum(map(len,group.values()))-2==379
            drawings=[o['images'] for o in options if o['key'] in group]
            assert len(set().union(*drawings))==379+6*len(group)
        elif name in ('horde','armature','soiree','furry','retro'):
            # These families already share one exact idle crop between these profiles.
            # All six new actions per profile must still be unique.
            skin,file,rect={
                'horde':('zombie-archive','assets/zombie-archive/p18.png',[618,4,172,332]),
                'armature':('oc-metalgear-archive','assets/wardrobe-archive/oc-134.png',[1231,4,295,333]),
                'soiree':('oc-tuxedo-archive','assets/wardrobe-archive/oc-136.png',[349,674,167,331]),
                'furry':('oc-furry-archive','assets/wardrobe-archive/oc-133.png',[426,342,206,334]),
                'retro':('oc-retro-archive','assets/wardrobe-archive/oc-140.png',[1123,998,170,327])
            }[name]
            a=('completion__augustine_eguabon',skin)
            b=('roster51__general_gb',skin)
            assert group[a]==group[b] and len(group[a])==1
            assert group[a][0][0]==file and group[a][0][2]==rect
            assert len(neutral_groups[name])==sum(map(len,group.values()))-1=={'retro':187,'furry':191,'soiree':192}.get(name,193)
            drawings=[o['images'] for o in options if o['key'] in group]
            assert len(set().union(*drawings))==len(neutral_groups[name])+6*len(group)
        else:
            assert len(neutral_groups[name])==sum(map(len,group.values())),name
    assert controls=={(o['uid'],o['id'],o['kind']) for o in options}
    assert TERRAIN|RELEVE|SIGNAL|RELIEF|SOMMET|CIMES|ASCENSION|CRETE|FRONT|cimes.PHASED<={o['key'] for o in options}
    options.sort(key=lambda o:(o['name'].casefold(),o['ep'],o['uid'],o['id']!='original',o['label'].casefold(),o['id']))
    by_uid=defaultdict(list)
    for o in options:
        by_uid[o['uid']].append(o)
    assert len(by_uid)==382 and all(rows[0]['id']=='original' for rows in by_uid.values())
    assert set(scores)==set(by_uid)
    assert sum(s['sheet'][0]=='R' for s in scores.values())==356
    assert len({s['sheet'][1] for s in scores.values()})==24
    for i,event in enumerate(EVENTS):
        combinations={(s['sheet'][1],tuple(map(tuple,s['steps'][i]))) for s in scores.values()}
        assert len(combinations)==len(scores),event
    originals=[rows[0] for rows in by_uid.values()]
    outfits=[o for o in options if o['id']!='original']
    cols=['Personnage','Épisode','Tenue']
    widths=[35,28,45]
    tail=['UID','Identifiant de tenue']
    end=[52,55]
    tables={}
    def table(name,note,labels,sizes,records,freeze=2):
        assert all(len(r)==len(sizes)==len(labels) for r in records)
        tables[name]=(note,labels,sizes,records,freeze)
    machine=json.loads((cache/'pieces.json').read_text())
    assert not machine['errors'] and machine['scores']==scores and machine['durations']==durations
    assert controls==set(map(tuple,machine['all']))
    parts={(r['uid'],r['id']):r for r in machine['rows']}
    assert set(parts)=={o['key'] for o in options if o['composite']} and len(parts)==len(machine['rows'])
    assemblies=[]
    for o in options:
        if not o['composite']:
            continue
        row=parts[o['key']]
        assert row['composite'] and row['type']==o['kind']
        signals=row['signals']
        assert len(signals)==2 and all(set(side)==set(CUES) for side in signals)
        readings=[]
        full=0
        for event in CUES:
            ticks=[side[event] for side in signals]
            assert all(0<=n<=durations[event] for n in ticks)
            if event in EVENTS:
                full+=min(ticks)==durations[event]
            readings.append(pair([f'{n} sur {durations[event]}' if n else EM for n in ticks]))
        o['articulated']=any(side[event] for side in signals for event in EVENTS)
        assemblies.append([o['name'],o['ep'],o['label'],YES if o['eligible'] else NO,
                           YES if o['articulated'] else NO,full]+readings+[o['uid'],o['id']])
    bilan.add(table,options,machine['families'],before_dite())
    cimes.add(table,options,EVENTS,assemblies)
    previous_groups=rythmes.add(table,options,OPENING,EARLY,SPECIALS,POSES)
    previous_groups.update(rythmes.remaining(table,options,MOVES))
    eclat.add(table,options,techniques)
    completed.add(table,options,relief(),sheets)
    profiles=[]
    for uid,items in by_uid.items():
        first,*costumes=items
        assert all(i['name']==first['name'] and i['ep']==first['ep'] for i in items)
        profiles.append([first['name'],first['ep'],first['medium'],first['total'],first['other'],first['groups'],
                         YES if first['eligible'] else NO,len(costumes),sum(o['drawn'] for o in costumes),
                         sum(o['medium']==BASE for o in costumes),sum(o['medium']==PARTS for o in costumes),
                         sum(o['mirror'] for o in costumes),sum(o['eligible'] for o in costumes),uid])
    table('Profils','Une ligne par incarnation. Les colonnes C à G décrivent la tenue d’origine. H à M concernent ses variantes équipables. Les rituels couvrent le corps, les mouvements articulés figurent dans Pièces.',
          ['Personnage','Épisode','Original','Images','Hors repos','Jeux de poses','Rituels du corps','Tenues','Avec action',
           'Repos seul','Pièces seules','Avec reflet','Avec rituels','UID'],
          [35,28,24,14,16,16,14,14,16,15,14,14,14,52],profiles)
    table('Intentions','Les dix partitions sont des créations pour CQC. Les nombres entre parenthèses indiquent la durée de chaque pose en images. Consultez Rituels pour les poses réellement accessibles à chaque tenue.',
          ['Personnage','Épisode','Inspiration','Motif','Intention','Tenue d’origine']+list(EVENTS.values())+['Partition source','UID'],
          [33,24,24,19,58,20]+[36]*len(EVENTS)+[59,52],[score(o,scores,durations) for o in originals])
    wardrobe=[]
    states=[]
    actions=[]
    rituals=[]
    for o in options:
        meta=[o['name'],o['ep'],o['label']]
        ids=[o['uid'],o['id']]
        src={'direct':'Local','archives':'Archive','differe':'À la demande'}[o['kind']]
        wardrobe.append(meta+[o['medium'],o['directions'],o['total'],o['rest'],o['other'],o['coverage'],
                        o['used'],o['groups'],YES if o['eligible'] else NO,src]+ids)
        states.append(meta+o['states']+ids)
        actions.append(meta+[o['groups'],o['used'],o['reused']]+o['labels']+ids)
        if o['eligible']:
            rituals.append(meta+[o['directions']]+o['rituals']+[o['merged'],0]+ids)
    table('Tenues','Les dessins incluent le repos. Les reflets exacts comptent une seule fois par tenue. Rituels décrit les gestes du corps. Les consignes articulées sont détaillées dans Pièces.',
          cols+['Support','Directions','Images','Repos','Hors repos','États sur 6','Commandes sur 10',
          'Jeux de poses','Rituels','Accès']+tail,widths+[25,30,13,13,15,14,17,16,14,20]+end,wardrobe)
    for tab,ref,base,scope in [('Dernier lot','5d1cca12',before_dite(),DITE),
                               ('Lot Rétro','d51b1202',before_retro(),RETRO),
                               ('Lot Furry','ca3fd0f6',before_furry(),FURRY),
                               ('Lot Soirée','78cfc137',before_soiree(),SOIREE),
                               ('Lot Armature','3a2e1aca',before_armature(),ARMATURE),
                               ('Lot Insigne','7264f42a',before_insigne(),INSIGNE),
                               ('Lot Horde','219211f4',before_horde(),HORDE),
                               ('Lot Essaim','00674e5d',before_essaim(),ESSAIM),
                               ('Lot Escale','1f9f4465',before_escale(),ESCALE),
                               ('Lot Binôme','8dda7013',before_binome(),BINOME),
                               ('Lot Relais','2b65bb75',before_relais(),RELAIS),
                               ('Lot Bastion','0493bc77',before_bastion(),BASTION),
                               ('Lot Envol','e89aadf2',before_envol(),ENVOL),
                               ('Lot Essor','6913eaea',before_essor(),ESSOR),
                               ('Lot Phare','67e7df92',before_phare(),PHARE),
                               ('Lot Vigie','335809b0',before_vigie(),VIGIE),
                               ('Lot Balise','7becf4ad',before_balise(),BALISE),
                               ('Lot Ressac','cecf5f78',before_ressac(),RESSAC),
                               ('Lot Sillage','2d58224f',before_sillage(),SILLAGE),
                               ('Lot Prisme','4f15d2ed',before_prisme(),PRISME),
                               ('Lot Flux','5f578e69',before_flux(),FLUX),
                               ('Lot Onde','e21c711c',before_onde(),ONDE),
                               ('Lot Delta','18fea19f',before_delta(),DELTA),
                               ('Lot Arc','2794e5f0',before_arc(),ARC),
                               ('Lot Rive','9dd7e9b8',before_rive(),RIVE),
                               ('Lot Cap','c4d54c62',before_cap(),CAP),
                               ('Lot Élan','c4f24c4b',before_elan(),ELAN),
                               ('Lot Front','2c1d2022',before_front(),FRONT),
                               ('Lot Crête','738f070a',before_crete(),CRETE),
                               ('Lot Ascension','d9a49547',before_ascension(),ASCENSION),
                               ('Lot Cimes','de58a90d',sommet(),CIMES),
                               ('Lot Sommet','935082f3',relief(),SOMMET),
                               ('Lot Relief','7cb8debf',signal(),RELIEF),
                               ('Lot Signal','3cb5eeb0',checkpoint(),SIGNAL)]:
        note=(f'Changements depuis {ref}. Les gestes donnent les dessins distincts par séquence, repos compris. '
              +('Les mouvements articulés de Fenrir sont détaillés dans Pièces.' if scope==SOMMET else
                'Une séquence compte dès deux dessins par sens source.'))
        table(tab,note,
          cols+['Images avant','Images après','Ajouts hors repos','Directions','Corps avant','Corps après',
                'États sur 6','Commandes sur 10','Jeux de poses','Séquences du corps sur 10']+list(EVENTS.values())+
                ['Fichier de repos','SHA-256 du repos','Planche des gestes','SHA-256 de la planche']+
                (['Lot' if scope==ELAN else 'Périmètre' if scope in WITH_CATALOGUE else 'Apport','Gestes des pièces'] if scope in (SOMMET,*WITH_RECTANGLES) else [])+
                (['Rectangle de repos dans le sens source'] if scope in (BASTION,RELAIS,BINOME,ESCALE,ESSAIM,HORDE,INSIGNE,ARMATURE,SOIREE,FURRY,RETRO,DITE) else
                 ['Rectangles de repos D puis G'] if scope in WITH_RECTANGLES else [])+tail,
          widths+[15,15,17,27,16,16,15,16,15,23]+[21]*len(EVENTS)+[62,75,62,75]+
          ([30,18] if scope in (SOMMET,*WITH_RECTANGLES) else [])+([34] if scope in WITH_RECTANGLES else [])+end,
          recent(wardrobe,options,sheets,base,scope,previous_groups))
    revised=[]
    for row in wardrobe:
        key=tuple(row[-2:])
        if key in REVISIONS:
            track,old=REVISIONS[key]
            path,digest=sheets[key][2:4]
            assert path==cimes.PAGES[key] and old!=digest and key in PRISME
            revised.append(row[:3]+[POSES[track],0,path,old,digest]+row[-2:])
    assert len(revised)==len(REVISIONS)
    table('Retouches','Corrections de Prisme depuis 2d58224f. Les cinq autres poses de chaque planche et le repos sont conservés. Lot Prisme conserve les empreintes initiales.',
          cols+['Pose remplacée','Gain de dessins','Planche','SHA-256 de Prisme','SHA-256 actuel']+tail,
          widths+[20,18,62,75,75]+end,revised)
    table('Poses','Cases du catalogue par direction. Le tiret indique une action sans piste, R une piste qui reprend le repos, P un assemblage de pièces. Deux nombres donnent droite puis gauche.',
          cols+list(POSES.values())+tail,widths+[16]*len(POSES)+end,states)
    table('Commandes','Dans une ligne, la même lettre indique les mêmes dessins hors repos. Le nombre donne les images distinctes par côté. R indique uniquement le repos et P un assemblage de pièces.',
          cols+['Jeux de poses','Hors repos','Repos seul']+list(MOVES.values())+tail,
          widths+[16]*3+[19]*10+end,actions)
    for name,scope in [
        ('Phases',DITE),('Phases Rétro',RETRO),('Phases Furry',FURRY),('Phases Soirée',SOIREE),('Phases Armature',ARMATURE),('Phases Insigne',INSIGNE),('Phases Horde',HORDE),('Phases Essaim',ESSAIM),('Phases Escale',ESCALE),('Phases Binôme',BINOME),('Phases Relais',RELAIS),('Phases Bastion',BASTION),('Phases Envol',ENVOL),('Phases Essor',ESSOR),('Phases Phare',PHARE),('Phases Vigie',VIGIE),('Phases Balise',BALISE),('Phases Ressac',RESSAC),('Phases Sillage',SILLAGE),
        ('Phases Prisme',PRISME),('Phases Flux',FLUX),('Phases Onde',ONDE),('Phases Delta',DELTA),
        ('Phases Arc',ARC),('Phases Rive',RIVE),('Phases Cap',CAP),('Phases Élan',ELAN),
        ('Phases initiales',OPENING)
    ]:
        table(name,'Les dix commandes de chaque tenue. Chaque nombre après une pose indique sa durée en images de simulation. Les trois temps et les durées sont identiques dans les deux sens.',
              cols+['Commande','Préparation','Phase active','Reprise','Dessins hors repos','Repos utilisé','Durée en images','ID de commande']+tail,
              widths+[22,42,42,42,16,15,16,24]+end,
              [[o['name'],o['ep'],o['label'],*row] for o in options if o['key'] in scope for row in o['phases']])
    table('Rituels','Les tenues compatibles indiquent les pistes successives choisies par le moteur et le nombre de dessins distincts par direction. Une barre sépare droite et gauche si leurs relevés diffèrent.',
          cols+['Directions']+list(CUES.values())+['Succession raccourcie','Séries dédiées']+tail,
          widths+[28]+[35]*len(CUES)+[38,16]+end,rituals)
    table('Pièces','Instants où le moteur fournit une consigne aux pièces, sur la durée de la séquence. Un tiret indique aucune consigne. Le nombre de dessins visibles peut rester inchangé.',
          cols+['Geste du corps','Consignes de pièces','Séquences complètes sur 10']+list(CUES.values())+tail,
          widths+[19,22,23]+[21]*len(CUES)+end,assemblies)
    changes=compare(wardrobe,options)
    table('Évolution','Comparaison avec la révision 531993f6. Les 74 apparences avec dessins d’action sans geste du corps sont toutes suivies. Une séquence compte si chaque sens source emploie au moins deux dessins.',
          cols+['Situation initiale','Support avant','Support après','Images avant','Images après',
                'Hors repos avant','Hors repos après','États avant sur 6','États après sur 6','Rituels avant',
                'Rituels après','Accès avant','Accès après','Séquences sur 10']+tail,
          widths+[26,24,24,14,14,15,15,15,15,16,16,19,19,19]+end,changes)
    shared=defaultdict(list)
    for o in options:
        if o['images']:
            shared[o['images']].append(o)
    repeats=[]
    for number,group in enumerate((g for g in shared.values() if len(g)>1),1):
        for o in group:
            repeats.append([number,o['name'],o['ep'],o['label'],o['total'],o['uid'],o['id']])
    table('Réemplois','Un groupe réunit les options dont tous les dessins du corps sont communs, reflets exacts compris. Les incarnations restent distinctes. Les pièces et les effets peuvent varier.',
          ['Groupe']+cols+['Images']+tail,[15]+widths+[14]+end,repeats)
    def summary(rows):
        return [len(rows),sum(o['drawn'] for o in rows),sum(o['medium']==BASE for o in rows),
                sum(o['medium']==PARTS for o in rows),sum(o['mirror'] for o in rows),
                sum(o['eligible'] for o in rows),len(set().union(*(o['images'] for o in rows)))]
    stats=[['Originaux']+summary(originals),['Tenues']+summary(outfits),['Ensemble']+summary(options)]
    assert stats[-1][-1]==len(all_rgba)
    coverage=[]
    for cue,label in EVENTS.items():
        outcomes=[o['counts'][cue] for o in options]
        multi=sum(bool(v) and min(v)>1 for v in outcomes)
        one=sum(bool(v) and min(v)==max(v)==1 for v in outcomes)
        absent=sum(not any(v) for v in outcomes)
        varied=len(outcomes)-multi-one-absent
        coverage.append([label,durations[cue],len(scores),multi,one,varied,absent,0])
    return tables,stats,len(resources),coverage


def profile_links(tables):
    # Spreadsheet rows are one-based. Route by incarnation even if labels repeat.
    profiles={row[-1]:i for i,row in enumerate(tables['Par profil'][3],4)}
    links=defaultdict(dict)
    origins={}
    for name in ('À animer','Profils complets'):
        for i,row in enumerate(tables[name][3],4):
            uid=row[-2]
            links[name][i]=f"'Par profil'!A{profiles[uid]}"
            origins.setdefault(uid,f"'{name}'!A{i}")
    assert origins.keys()==profiles.keys()
    for uid,i in profiles.items():
        links['Par profil'][i]=origins[uid]
    slots={tuple(row[-2:]):i for i,row in enumerate(tables['Tenues'][3],4)}
    for i,request in enumerate(tables['Catalogue P50'][3],4):
        if request[5]!='Arsenal':
            links['Catalogue P50'][i]=f"'Tenues'!A{slots[tuple(request[-2:])]}"
    phases={}
    for name,(_,_,_,rows,_) in tables.items():
        if name.startswith('Phases ') and name!='Phases Éclat':
            for i,row in enumerate(rows,4):
                phases.setdefault(tuple(row[-2:]),f"'{name}'!A{i}")
    for i,row in enumerate(tables['Rythmes'][3],4):
        links['Rythmes'][i]=phases[tuple(row[-2:])]
    actions={tuple(r[-2:]):i for i,r in enumerate(tables['Commandes'][3],4)}
    for name in ('À enrichir','Enchaînements'):
        for i,row in enumerate(tables[name][3],4):
            links[name][i]=f"'Commandes'!A{actions[tuple(row[-2:])]}"
    return links


def make_book(tables,stats,count,coverage):
    data=BytesIO()
    book=xlsxwriter.Workbook(data,{'in_memory':True,'strings_to_urls':False,'strings_to_formulas':False})
    book.set_properties({'title':'CQC  •  Registre des animations du Versus','author':'CQC','created':RELEASE})
    navy='#112B36'
    green='#156D60'
    white='#FFFFFF'
    def fmt(**kw):
        return book.add_format(dict({'font_name':'Calibri','font_size':11,'font_color':navy,
                                     'indent':1,'valign':'vcenter','text_wrap':True},**kw))
    title=fmt(font_color=white,bg_color=navy,font_size=16,bold=True)
    sub=fmt(font_color=white,bg_color=green,bold=True)
    note=fmt(font_color='#174F42',bg_color='#DBF0E9')
    link=fmt(font_color=green,bg_color='#DBF0E9',bold=True,underline=1,align='center',indent=0)
    text=[fmt(bg_color=c) for c in (white,'#F0F5F7')]
    figures=[fmt(bg_color=c,align='center',indent=0) for c in (white,'#F0F5F7')]
    accent=fmt(bg_color='#DDF1E7',bold=True,font_color=green)
    warn=fmt(bg_color='#FFF1C6',font_color='#7D5211',bold=True,align='center',indent=0)
    none=fmt(bg_color='#F7F8F8',font_color='#687A80',align='center',indent=0)
    badge=fmt(bg_color='#E3EFF9',bold=True,font_color='#254F70')
    percent=[fmt(bg_color=c,align='center',indent=0,num_format='0.00%') for c in (white,'#F0F5F7')]
    names=['Avancement','Synthèse',*(k for k in tables if k!='Avancement')]
    sheets={name:book.add_worksheet(name) for name in names}
    for n,ws in sheets.items():
        ws.hide_gridlines(2)
        ws.set_tab_color({'Synthèse':navy,'Poses':'#517F93','Commandes':'#38638B','Rituels':'#BE8B3B',
                          'Dernier lot':'#824B70','Profils complets':'#58669B'}.get(n,green))
        ws.set_landscape()
        ws.fit_to_pages(1,0)
        ws.set_paper(9)
        ws.set_footer('&LCQC   /   '+n+'&R&P   /   &N')
        ws.set_margins(.25,.25,.35,.35)
        ws.set_zoom(82)
    def jump(ws,i,j,target):
        ws.write_url(i,j,"internal:'"+target+"'!A1",link,target)
    ws=sheets['Synthèse']
    ws.set_portrait()
    ws.fit_to_pages(1,1)
    top=['Avancement','Par commande','Enchaînements','À enrichir','Rythmes','Par profil','À animer','Profils complets']
    # Reserve one row for the latest sheets and another for previous deliveries.
    history=['Dernier lot','Phases']+[k for k in tables if k.startswith('Lot ')][:6]
    index=[k for k in tables if k not in top and k not in history]
    archives=[k for k in index if k.startswith(('Lot ','Phases '))]
    overflow=max(0,len(index)-16)
    extra=archives[-overflow:] if overflow else []
    index=[k for k in index if k not in extra]
    assert len(index)<=16
    for col,target in enumerate(top):
        jump(ws,0,col,target)
    ws.set_row(0,39)
    ws.set_row(1,28)
    for i,target in enumerate(index):
        jump(ws,1+i//8,i%8,target)
    ws.set_row(2,26)
    for j,w in enumerate([24,16,18,16,16,17,17,19]):
        ws.set_column(j,j,w)
    ws.write_row('A4',['CQC  /  Versus','Options','Avec action','Repos seul','Pièces seules','Avec reflet','Rituels du corps','Dessins distincts'],sub)
    ws.set_row(3,35)
    for i,row in enumerate(stats,4):
        ws.write_row(i,0,row,accent if i==6 else text[i%2])
        ws.set_row(i,25)
    ws.set_row(7,28)
    for col,target in enumerate(history):
        jump(ws,7,col,target)
    ws.write_row('A9',['Événement','Durée en images','Partitions écrites','Au moins 2 dessins','1 dessin','Variable selon le côté','Sans geste du corps','Séries dédiées'],sub)
    ws.set_row(8,38)
    for i,row in enumerate(coverage,9):
        ws.write(i,0,row[0],text[i%2])
        ws.write_row(i,1,row[1:],figures[i%2])
        ws.set_row(i,26)
    parts=tables['Pièces'][3]
    joint=sum(r[4]==YES for r in parts)
    both=sum(r[3]==r[4]==YES for r in parts)
    total=stats[-1][1]
    combined=stats[-1][6]+joint-both
    gained=stats[-1][6]-632
    changes=tables['Dernier lot'][3]
    additions=sum(r[5] for r in changes)
    restored=sum(r[8] for r in tables['Poses complétées'][3])
    _,_,old,added,now,commands_count,_,remaining=tables['Par commande'][3][0]
    balance=(f'Il reste {remaining:,} commandes sur {len(tables["À enrichir"][3])} tenues sous ce seuil.'
             if remaining else 'Toutes les tenues dessinées atteignent ce seuil pour leurs dix commandes.')
    guide=[
        ('Périmètre',f'Au {RELEASE:%d/%m/%Y}, le Versus comprend 382 incarnations avec Parallaxe. Les colonnes D à G du bilan des gestes répartissent les {total:,} apparences selon les dessins accessibles pour chaque événement.'.replace(',',' ')),
        ('Catalogue P50','Les deux adaptations de Paz et X Raiden VR disposent désormais de gestes. Les 2 987 demandes sont reliées, dont 2 986 dans Versus et le corps R-00 dans Arsenal.'),
        ('Rythmes','Sur les 2 711 tenues à six poses, 27 110 commandes utilisent trois dessins distincts, contre 23 864 avant. La feuille Rythmes détaille les 504 tenues concernées. Les durées et les contacts sont conservés.'),
        ('Par commande',f'{now:,} commandes sur {commands_count:,} utilisent au moins trois dessins hors repos par côté. Le précédent relevé en comptait {old:,}. La feuille distingue les familles de tenues et les commandes.'.replace(',',' ')),
        ('Enchaînements',f'Depuis bf053264 le nombre de commandes à trois dessins ou plus a augmenté de {added:,}. Les liens ouvrent le détail par tenue. {balance}'.replace(',',' ')),
        ('Éclat','Gray Fox et Raiden Prototype ont gagné six dessins dédiés sur chacune de douze tenues. Les dix commandes utilisent trois dessins chacune. Les gestes du match et le taux de couverture restent inchangés.'),
        ('Dernier lot',f'Depuis 5d1cca12, {len(changes)} tenues Dité et châssis ont gagné six états, soit {additions} dessins hors repos. La feuille Retouches distingue les deux corrections de Prisme.'),
        ('Raiden · Épilogue','La tenue de MGS4 conserve le repos alité du menu et les six poses de la planche 214. Son dessin de repos debout, réservé au combat, est exclu du décompte des images du catalogue.'),
        ('Profils complets',f'Les 369 tenues Dité et les 345 châssis ont des gestes. Les {len(cimes.PROFILES)} profils complets réunissent {len(tables["Profils complets"][3])} apparences, dont 26 avec des consignes de pièces seules pour les dix gestes.'),
        ('Poses complétées',f'Le lot Sommet avait complété les pistes de sept apparences déjà animées en récupérant {restored} dessins dans les planches existantes. Le dernier lot les conserve.'),
        ('Utilitaires','Cinq tenues d’origine et quatre variantes de Raiden reprenaient le repos pour la dixième commande. Les deux directions mobilisent maintenant une case différente, déjà comptabilisée parmi les dessins accessibles.'),
        ('Évolution',f'Par rapport à la révision 531993f6, {gained} apparences supplémentaires disposent de gestes du corps. Le tableau Évolution permet de distinguer les dessins ajoutés des poses déjà disponibles.'),
        ('Pièces',f'{joint} assemblages sur {len(parts)} reçoivent des consignes de mouvement. Avec {both} cas commun aux gestes du corps, {combined} apparences ont une séquence du corps ou des pièces. Une consigne ne garantit pas un mouvement visible.'),
        ('Dessins distincts',f'Les {count} sources PNG distinctes des sprites ont été contrôlées par empreinte. Le total élimine les doublons de pixels visibles et les reflets horizontaux exacts, y compris entre les options. Les pièces seules sont hors décompte.'),
        ('Avec action','Au moins un dessin diffère du repos. Ce critère ne garantit ni animation complète, ni geste inédit. Les colonnes Avec reflet et Avec rituels peuvent recouper les autres colonnes.'),
        ('Directions','D désigne la droite et G la gauche. Une barre sépare la droite et la gauche si les comptes diffèrent. Une tenue peut avoir deux repos et des actions en reflet ou un repos en reflet et deux dessins par action.'),
        ('Poses','Les pistes sont comptées hors repos, sauf la colonne Repos. Le tiret indique une piste absente. R seul signale la reprise du repos, + R un partage partiel avec le repos. P désigne des pièces articulées.'),
        ('Six états','Marche, garde, position accroupie, attaque, impact et K.-O. sont comptés lorsque la piste propose au moins un dessin hors repos pour chaque côté source. Les effets et déplacements du corps entier ne créent aucun dessin supplémentaire.'),
        ('Commandes','La simulation des dix commandes échantillonne le sélecteur des images sans interruption. Pour chaque tenue, chaque lettre désigne un ensemble de dessins hors repos. Les changements de durée et d’ordre ne créent pas un nouvel ensemble.'),
        ('Intentions','Les dix partitions de chacun des 382 profils utilisent 24 motifs. Pour 356 profils, un trait du récit inspire les gestes. Les 26 autres sont des extrapolations libres. Le motif peut rester seul si la tenue manque de poses.'),
        ('Rituels','Le moteur assemble des poses existantes. Les durées se lisent en images à 60 images par seconde. Rituels indique les pistes obtenues et les dessins différents par côté. Aucune série de dessins dédiée à la chorégraphie n’est ajoutée.'),
        ('Aperçu et final','La sélection et le retrait dépendent aussi du cadre et des images déjà décodées. Le geste final accompagne l’entrée et la sortie du vainqueur dans la scène de finition. Les poses d’impact restent prioritaires.'),
        ('À la demande','Les 322 variantes à la demande ont été vérifiées à nouveau en six lots. Les commandes et les rituels de chaque planche sont relevés dans le jeu. Les deux assemblages sont vérifiés dans la feuille Pièces.'),
        ('Portée','Les poses viennent des catalogues actifs avec vérification locale des empreintes. Le registre ne certifie ni la disponibilité en ligne, ni la fidélité visuelle aux œuvres d’origine.'),
    ]
    for i,(label,body) in enumerate(guide,20):
        ws.set_row(i,45)
        ws.write(i,0,label,sub)
        ws.merge_range(i,1,i,7,body,text[i%2])
    if extra:
        start=20+len(guide)
        ws.merge_range(start,0,start,7,'Archives des lots et des phases',sub)
        for i,target in enumerate(extra):
            line=start+1+i//8
            ws.set_row(line,28)
            jump(ws,line,i%8,target)
    ws.freeze_panes(2,0)
    destinations=profile_links(tables)
    profile_style=[fmt(bg_color=c,font_color=green,bold=True,underline=1) for c in (white,'#F0F5F7')]
    for name,(desc,headers,widths,rows,freeze) in tables.items():
        ws=sheets[name]
        ws.merge_range(0,0,0,1,'Versus    /    '+name,title)
        jump(ws,0,2,'Synthèse')
        ws.merge_range(1,0,1,5,desc,note)
        ws.set_row(0,35)
        ws.set_row(1,42)
        ws.set_row(2,38)
        ws.write_row(2,0,headers,sub)
        ws.freeze_panes(3,freeze)
        ws.autofilter(2,0,len(rows)+2,len(headers)-1)
        ws.repeat_rows(0,2)
        for j,w in enumerate(widths):
            ws.set_column(j,j,w)
        for i,row in enumerate(rows,3):
            lines=2
            for j,v in enumerate(row):
                style=text[i%2]
                if v is None or v in (EM,RIG):
                    style=none
                elif v=='R' or v==BASE:
                    style=warn
                elif v==YES:
                    style=accent
                elif (name in ('Avancement','Par profil','Par commande') and j==6) or (name=='Demandes P50' and j in (7,8)):
                    style=percent[i%2]
                elif name in ('Avancement','Par commande') and i==3:
                    style=accent
                elif isinstance(v,int):
                    style=figures[i%2]
                elif (j==(3 if name=='Réemplois' else 2) and name not in ('Profils','Intentions') and row[-1]=='original') or v in (PARTS,MIXED):
                    style=badge
                elif name=='Intentions' and j==5:
                    style=warn if v=='Motif seul' else accent
                if isinstance(v,str):
                    lines=max(lines,sum(1+len(part)//int(widths[j]*.80) for part in v.split('\n')))
                if j==0 and name in destinations and i+1 in destinations[name]:
                    ws.write_url(i,j,'internal:'+destinations[name][i+1],profile_style[i%2],v)
                else:
                    ws.write(i,j,v,style)
            # Long names and grouped directions need room at normal zoom.
            ws.set_row(i,lines*15+(17 if name in ('Intentions','Rituels') else 4))
    book.close()
    # Level 6 yields a smaller stream for the repetitive Poses table.
    # Preserve the XML and timestamps of every workbook member.
    pose_sheet=f"xl/worksheets/sheet{names.index('Poses')+1}.xml"
    compressed=BytesIO()
    with ZipFile(data) as source, ZipFile(compressed,'w') as archive:
        for member in source.infolist():
            level=6 if member.filename==pose_sheet else 9
            archive.writestr(member,source.read(member),compresslevel=level)
    return compressed.getvalue()


def check(binary,tables,stats,coverage):
    with ZipFile(BytesIO(binary)) as z:
        assert z.testzip() is None
        summary=ET.fromstring(z.read('xl/worksheets/sheet2.xml'))
        links=summary.findall('.//{*}hyperlink')
        assert len({a.attrib['ref'] for a in links})==len(links)
        assert sorted(a.attrib['location'] for a in links)==sorted(f"'{name}'!A1" for name in tables)
        for i,(name,(_,labels,_,rows,_)) in enumerate(tables.items(),1):
            n=i if i==1 else i+1
            root=ET.fromstring(z.read(f'xl/worksheets/sheet{n}.xml'))
            hrefs=root.findall('.//{*}hyperlink')
            targets={a.attrib['ref']:a.attrib['location'] for a in hrefs}
            assert targets.pop('C1')=="'Synthèse'!A1"
            assert len(targets)+1==len(hrefs)
            names={'Par profil','À animer','Profils complets'}
            if name=='Rythmes':
                assert len(targets)==len(rows)==504
                for nrow,entry in enumerate(rows,4):
                    tab,start=targets[f'A{nrow}'].rsplit('!A',1)
                    sheet=tab.strip("'")
                    assert sheet.startswith('Phases ') and sheet!='Phases Éclat'
                    offset=int(start)-4
                    lines=tables[sheet][3][offset:offset+10]
                    assert [line[10] for line in lines]==list(MOVES)
                    assert all(line[-2:]==entry[-2:] for line in lines)
            elif name in ('À enrichir','Enchaînements'):
                assert len(targets)==len(rows)
                if name=='Enchaînements':
                    assert len(rows)==678
                for nrow,entry in enumerate(rows,4):
                    tab,start=targets[f'A{nrow}'].rsplit('!A',1)
                    assert tab=="'Commandes'"
                    line=tables['Commandes'][3][int(start)-4]
                    assert line[-2:]==entry[-2:]
                    values=[min(int(n.split()[0]) for n in v.split(' · ')[-1].split(' / ')) for v in line[6:16]]
                    count=sum(n<3 for n in values)
                    if name=='Enchaînements':
                        assert entry[5]+entry[6]==entry[7]==10-count
                        assert entry[8]==count and entry[11]==line[3]
                    else:
                        assert count==entry[6]>0
            elif name=='Catalogue P50':
                assert len(targets)==2986
                for nrow,request in enumerate(rows,4):
                    ref=f'A{nrow}'
                    if request[5]=='Arsenal':
                        assert ref not in targets
                        continue
                    dest,number=targets[ref].rsplit('!A',1)
                    assert dest=="'Tenues'" and int(number)>=4
                    target=tables['Tenues'][3][int(number)-4]
                    assert target[-2:]==request[-2:] and (target[2],target[3])==tuple(request[6:8])
            else:
                assert len(targets)==(len(rows) if name in names else 0),name
            for number,r in enumerate(rows if name in names else (),4):
                tab,line=targets[f'A{number}'].rsplit('!A',1)
                destination=tab.strip("'")
                is_profile=name=='Par profil'
                expected=('À animer' if r[7] else 'Profils complets') if is_profile else 'Par profil'
                assert destination==expected
                records=tables[destination][3]
                offset=int(line)-4
                assert 0<=offset<len(records)
                assert records[offset][-2 if is_profile else -1]==r[-1 if is_profile else -2]
                if is_profile and offset:
                    assert records[offset-1][-2]!=r[-1]
            assert root.find('.//{*}pane').attrib['state']=='frozen'
            assert root.find('.//{*}autoFilter').attrib['ref']==f'A3:{xl_col_to_name(len(labels)-1)}{len(rows)+3}'
    book=load_workbook(BytesIO(binary),read_only=True,data_only=True)
    assert book.sheetnames==['Avancement','Synthèse',*(k for k in tables if k!='Avancement')]
    rows=book['Synthèse'].iter_rows(min_row=5,max_row=7,values_only=True)
    assert list(map(list,rows))==stats
    rows=book['Synthèse'].iter_rows(min_row=10,max_row=19,values_only=True)
    assert list(map(list,rows))==coverage
    for name,(_,labels,_,records,_) in tables.items():
        sheet=book[name]
        assert sheet.max_row==len(records)+3 and sheet.max_column==len(labels)
        for i,(got,ref) in enumerate(zip(sheet.iter_rows(min_row=3,values_only=True),[labels,*records],strict=True),3):
            assert tuple(ref)==got,(name,i,got[:3])
    assert stats[-1][1]==sum(row[1] for row in stats[:2])
    for row in stats:
        assert row[1]==sum(row[2:5]),row
    assert stats[0][1]==382
    assert stats[1][1]==len(tables['Tenues'][3])-382
    assert len(tables['Intentions'][3])==382
    assert len({row[4] for row in tables['Intentions'][3]})==382
    for col in range(6,16):
        assert len({(row[3],row[col]) for row in tables['Intentions'][3]})==382
    assert {row[-1] for row in tables['Intentions'][3]}=={row[-1] for row in tables['Profils'][3]}
    assert len(coverage)==10 and sum(row[2] for row in coverage)==3820
    assert all(sum(row[3:7])==stats[-1][1] and row[7]==0 for row in coverage)
    # Recount the reported numbers from the legible cells after export.
    for column,row in enumerate(coverage,4):
        distribution=[0,0,0,stats[-1][1]-len(tables['Rituels'][3])]
        for line in tables['Rituels'][3]:
            counts=[0 if txt==EM else int(txt.rsplit(' · ',1)[1]) for txt in line[column].split(' / ')]
            index=0 if min(counts)>=2 else 1 if min(counts)==max(counts)==1 else 3 if not any(counts) else 2
            distribution[index]+=1
        assert distribution==row[3:7],(row[0],distribution)
    assert stats[-1][6]==len(tables['Rituels'][3])
    assert all(row[-3]==0 for row in tables['Rituels'][3])
    expected={tuple(row[-2:]) for row in tables['Tenues'][3] if row[11]==YES}
    assert expected=={tuple(row[-2:]) for row in tables['Rituels'][3]}
    assert TERRAIN|RELEVE|SIGNAL|RELIEF|CIMES|ASCENSION|CRETE|FRONT|cimes.PHASED<=expected
    before=previous()
    after={tuple(r[-2:]):r for r in tables['Tenues'][3]}
    assert {key for key,record in before.items() if record[4]==YES}<=expected
    assert before.keys()<=after.keys()
    report={tuple(r[-2:]):r for r in tables['Évolution'][3]}
    assert len(report)==len(tables['Évolution'][3])
    tracked={key for key,record in before.items() if record[2] and record[4]==NO}
    assert len(tracked)==74 and tracked<=report.keys()
    assert {key for key in expected if key not in before or before[key][4]==NO}=={
        key for key,r in report.items() if r[12]!=YES and r[13]==YES}
    for key,row in report.items():
        if key in before:
            assert tuple(row[4:16:2])==before[key]
        assert row[5:16:2]==[after[key][i] for i in (3,5,7,8,11,12)]
        assert (row[16]==0 if key not in expected else 0<=row[16]<=10)
    reference=before_dite()
    assert reference.keys()==after.keys()
    assert {key for key,row in report.items() if row[3]=='Nouvelle option'}==bilan.ADDITIONS
    assert bilan.ADDITIONS & RELAIS=={('archive__raiden_vr','official--x-raiden-vr-adaptation')}
    for key in bilan.ADDITIONS & RELAIS:
        assert before_relais()[key]==(BASE,1,0,0,NO,'Archive')
        assert reference[key]==(MANY,7,6,6,YES,'Archive')
        assert after[key][3:13]==[MANY,MIRROR_D,7,1,6,6,10,4,YES,'Archive']
    assert bilan.ADDITIONS & ELAN=={key for key in bilan.ADDITIONS if key[0]=='archive__paz'}
    def changes_since(base):
        return {k for k in base if tuple(after[k][i] for i in (3,5,7,8,11,12))!=base[k]}
    # Rebuild the cumulative scope backwards, so every earlier reference
    # includes the latest lot and each historical row is checked once per release.
    cumulative=set(DITE)
    for earlier,scope in [(before_retro,RETRO),(before_furry,FURRY),(before_soiree,SOIREE),(before_armature,ARMATURE),(before_insigne,INSIGNE),(before_horde,HORDE),(before_essaim,ESSAIM),(before_escale,ESCALE),(before_binome,BINOME),(before_relais,RELAIS),(before_bastion,BASTION),(before_envol,ENVOL),(before_essor,ESSOR),(before_phare,PHARE),
                          (before_vigie,VIGIE),(before_balise,BALISE),(before_ressac,RESSAC),
                          (before_sillage,SILLAGE),(before_prisme,PRISME),(before_eclat,eclat.KEYS)]:
        cumulative.update(scope)
        assert changes_since(earlier())==cumulative,earlier.__name__
    changed=changes_since(reference)
    batch={tuple(r[-2:]):r for r in tables['Dernier lot'][3]}
    assert len(batch)==len(tables['Dernier lot'][3]) and batch.keys()==DITE
    assert changed==DITE
    catalogue={tuple(r[-2:]) for r in tables['Catalogue P50'][3]}
    assert CAP-catalogue==CAP_EXTRAS
    assert RIVE|ARC|DELTA<=catalogue
    assert ONDE-catalogue==ONDE_EXTRAS
    assert FLUX<=catalogue
    assert PRISME-catalogue==PRISME_EXTRAS
    assert SILLAGE|RESSAC|BALISE|VIGIE|PHARE<=catalogue
    assert ESSOR-catalogue==cimes.ESSOR_EXTRAS
    assert ENVOL-catalogue==cimes.ENVOL_EXTRAS
    assert BASTION-catalogue==cimes.BASTION_EXTRAS
    assert RELAIS-catalogue==cimes.RELAIS_EXTRAS
    assert BINOME-catalogue==cimes.BINOME_EXTRAS
    assert ESCALE<=catalogue
    assert ESSAIM<=catalogue
    assert HORDE-catalogue==cimes.HORDE_EXTRAS
    assert INSIGNE-catalogue==cimes.INSIGNE_EXTRAS
    assert ARMATURE-catalogue==cimes.ARMATURE_EXTRAS
    assert SOIREE-catalogue==cimes.SOIREE_EXTRAS
    assert FURRY-catalogue==cimes.FURRY_EXTRAS
    assert RETRO-catalogue==cimes.RETRO_EXTRAS
    assert DITE-catalogue==cimes.DITE_EXTRAS
    for sheet,scope,expected_files in [
        ('Dernier lot',DITE,370),('Lot Rétro',RETRO,187),('Lot Furry',FURRY,189),('Lot Soirée',SOIREE,191),('Lot Armature',ARMATURE,190),('Lot Insigne',INSIGNE,202),('Lot Horde',HORDE,190),('Lot Essaim',ESSAIM,126),('Lot Escale',ESCALE,48),('Lot Binôme',BINOME,18),('Lot Relais',RELAIS,32),('Lot Bastion',BASTION,27),('Lot Envol',ENVOL,105),('Lot Essor',ESSOR,50),('Lot Phare',PHARE,66),('Lot Vigie',VIGIE,48),('Lot Balise',BALISE,24),('Lot Ressac',RESSAC,12),
        ('Lot Sillage',SILLAGE,12),('Lot Prisme',PRISME,120),('Lot Flux',FLUX,20),
        ('Lot Onde',ONDE,106),('Lot Delta',DELTA,80),('Lot Arc',ARC,30),
        ('Lot Rive',RIVE,30),('Lot Cap',CAP,33),('Lot Élan',ELAN,62)
    ]:
        rows=tables[sheet][3]
        lot={tuple(r[-2:]):r for r in rows}
        assert len(lot)==len(rows) and lot.keys()==scope,sheet
        digests=[sha for row in rows for sha in row[26].splitlines()]
        assert len(set(digests))==len(digests)==expected_files,sheet
        if scope==ELAN:
            assert sum(lot[k][5] for k in ELAN-set(cimes.RISING))==288
    assert {tuple(r[-2:]) for r in tables['Lot Front'][3]}==FRONT
    assert {tuple(r[-2:]) for r in tables['Lot Crête'][3]}==CRETE
    assert {tuple(r[-2:]) for r in tables['Lot Ascension'][3]}==ASCENSION
    assert {tuple(r[-2:]) for r in tables['Lot Cimes'][3]}==CIMES
    assert {tuple(r[-2:]) for r in tables['Lot Sommet'][3]}==SOMMET
    assert {tuple(r[-2:]) for r in tables['Lot Relief'][3]}==RELIEF
    assert {tuple(r[-2:]) for r in tables['Lot Signal'][3]}==SIGNAL
    assert {key for key,record in reference.items() if record[4]==YES}<=expected
    sequence={tuple(r[-2:]):r for r in tables['Rituels'][3]}
    for key,row in batch.items():
        old=reference[key]
        current=after[key]
        assert row[:3]==current[:3]
        assert row[3:12]==[old[1],current[5],current[7]-old[2],current[4],old[4],current[11],
                           current[8],current[9],current[10]]
        assert row[12]==report[key][16]==len(EVENTS)
        assert row[27:29]==['P50' if key in catalogue else 'Hors P50',NO] and key in sequence
        assert row[25].splitlines()==cimes.paths(key)
        idle=[[file,sha,list(map(int,bounds.split(' · ')))] for file,sha,bounds in zip(
            row[23].splitlines(),row[24].splitlines(),row[29].splitlines(),strict=True)]
        assert idle==cimes.IDLES[key]
        # Count drawings again from the tracks exported to Rituels, including
        # right/left asymmetry. Never add directions or mirrored cells.
        counts=[]
        for event in sequence[key][4:14]:
            sides=[int(s.rsplit(' · ',1)[1]) if s!=EM else 0 for s in event.split(' / ')]
            counts.append(pair(sides))
        assert row[13:23]==counts
        assert old[0]==BASE and current[6]==old[1],key
        assert current[4]==(MIRROR_ACTIONS if key in cimes.PAIRED else MIRROR_G if key in cimes.LEFT_IDLE else MIRROR_D),key
        assert current[7:10]==[6,6,10],key
    for key in PRISME:
        if key[0]=='roster50__doktor_mgr':
            assert sequence[key][5]=='Garde → Accroupi · 2',sequence[key][5]
    groups={tuple(r[-2:]):r for r in tables['Commandes'][3]}
    for sheet,scope,counters,brief,special_ticks,total_ticks in [
        ('Phases initiales',OPENING,4,395,42221,74443),
        ('Phases Élan',ELAN,28,93,15501,27367),('Phases Cap',CAP,12,87,10107,17232),
        ('Phases Rive',RIVE,5,80,8410,14885),('Phases Arc',ARC,5,85,7905,14380),
        ('Phases Delta',DELTA,10,185,22285,39455),('Phases Onde',ONDE,13,214,29179,51737),
        ('Phases Flux',FLUX,5,35,5210,9515),('Phases Prisme',PRISME,6,234,32868,58452),
        ('Phases Sillage',SILLAGE,0,36,3168,5760),('Phases Ressac',RESSAC,0,24,3300,5844),
        ('Phases Balise',BALISE,0,78,7128,12276),('Phases Vigie',VIGIE,12,132,13098,23376),
        ('Phases Phare',PHARE,18,150,18162,32232),('Phases Essor',ESSOR,0,90,14740,25570),
        ('Phases Envol',ENVOL,7,231,29113,51597),
        ('Phases Bastion',BASTION,0,54,8721,14553),
        ('Phases Relais',RELAIS,0,80,8720,15624),
        ('Phases Binôme',BINOME,0,36,4941,8802),
        ('Phases Escale',ESCALE,0,72,13950,24174),
        ('Phases Essaim',ESSAIM,0,354,37746,66552),
        ('Phases Horde',HORDE,0,495,52705,93560),
        ('Phases Insigne',INSIGNE,0,521,53993,97727),
        ('Phases Armature',ARMATURE,0,495,52705,93560),
        ('Phases Soirée',SOIREE,0,499,53033,94103),
        ('Phases Furry',FURRY,0,492,52429,93067),
        ('Phases Rétro',RETRO,0,488,51917,92121),
        ('Phases',DITE,0,964,102583,182132)
    ]:
        phases_table=tables[sheet][3]
        seen={(tuple(r[-2:]),r[10]) for r in phases_table}
        assert len(phases_table)==len(seen)==len(scope)*len(MOVES)
        for r in phases_table:
            key=tuple(r[-2:])
            command=r[10]
            assert key in scope and r[3]==MOVES[command]
            group=groups[key][6+list(MOVES).index(command)]
            assert group.split(' · ')[-1]==str(count_cells(range(r[7]),r[8]==YES)),(key,command,group,r)
            assert sum(int(run.rsplit(' · ',1)[1]) for segment in r[4:7] if segment!=EM
                       for run in segment.split(' → '))==r[9]
        specials=[r for r in phases_table if r[10] in SPECIALS]
        parries=[r for r in specials if r[10]=='specialBack' and r[-2] in PARRIES]
        assert len(parries)==counters
        for r in parries:
            prefix='Parade dédiée · ' if tuple(r[-2:]) in eclat.KEYS else 'Garde · '
            assert r[5].startswith(prefix) and 'Attaque' not in r[6]
        if scope==BASTION:
            # Field care and camp rest reverse each other without ever showing a strike.
            support={'specialBack':['guard','crouch','walk'],'utility':['walk','crouch','guard']}
            for r in phases_table:
                if r[10] in support:
                    assert [segment.rsplit(' · ',1)[0] for segment in r[4:7]]==[POSES[v] for v in support[r[10]]]
        if scope<=THREE_POSES:
            basics=[r for r in phases_table if r[10] not in SPECIALS]
            assert len(basics)==5*len(scope) and all(r[7:9]==[3,NO] for r in basics)
            assert sum(r[5].endswith(' · 1') for r in basics)==len(scope)
            assert sum(r[9] for r in basics)==total_ticks-special_ticks
            patterns=defaultdict(dict)
            for row in phases_table:
                ordered=[segment.rsplit(' · ',1) for segment in row[4:7]]
                assert len({name for name,_ in ordered})==3 and row[8]==NO
                track,prep,active,recovery,*outer=PHASE_COMMANDS[row[-2],row[10]]
                if scope in (VIGIE,PHARE,ESSOR,ENVOL,BASTION,RELAIS,BINOME,ESCALE,ESSAIM,HORDE,INSIGNE,ARMATURE,SOIREE,FURRY,RETRO,DITE):
                    assert [ordered[0][0],ordered[2][0]]==[POSES[v] for v in outer],row
                assert ordered[1][0]==POSES[track] and [int(n) for _,n in ordered]==[prep,active,recovery]
                patterns[tuple(row[-2:])][row[10]]=tuple(name for name,_ in ordered)
            per_profile={}
            for key,pattern in patterns.items():
                # Ignore durations when checking for differences between profiles.
                ordered=tuple(pattern[cmd] for cmd in MOVES)
                assert per_profile.setdefault(key[0],ordered)==ordered,key
                assert len(set(map(frozenset,ordered)))==groups[key][3]==4
            assert len(set(per_profile.values()))==len(per_profile)==len({uid for uid,_ in scope})
        assert len(specials)==5*len(scope) and all(r[7:9]==[3,NO] for r in specials)
        assert sum(r[5].endswith(' · 1') for r in specials)==brief
        assert sum(r[9] for r in specials)==special_ticks and sum(r[9] for r in phases_table)==total_ticks
    assert stats[-1][6]==3044+len(batch)
    completed.verify(tables,relief())
    cimes.verify(tables)
    assert sum(r[6] for r in tables['Éclat'][3])==72
    assert stats[-1][-1]-41237==sum(r[5] for r in batch.values())==2220
    bilan.verify(tables,stats[-1][1])
    pieces=tables['Pièces'][3]
    assert {tuple(row[-2:]) for row in pieces if row[4]==YES}=={tuple(row[-2:]) for row in pieces}
    assert {tuple(row[-2:]) for row in pieces if row[3]==YES}=={('core__cunningham','original')}
    assert tables['Avancement'][3][0][2:6]==[3070,len(batch),3070+len(batch),len(after)]
    assert tables['Avancement'][3][0][8:10]==[stats[-1][6],0]
    assert tables['Avancement'][3][0][14]==stats[-1][6]
    assert len(pieces)==sum(row[3] in (PARTS,MIXED) for row in tables['Tenues'][3])
    for row in pieces:
        key=tuple(row[-2:])
        assert row[3]==after[key][11] and after[key][3] in (PARTS,MIXED)
        assert (row[4]==YES)==any(cell!=EM for cell in row[6:16])
        assert all(isinstance(cell,str) for cell in row[6:18])
        assert row[5]==sum(cell==f'{event[1]} sur {event[1]}' for cell,event in zip(row[6:16],coverage,strict=True))
    # Liquid Ocelot used only three sets when every phase held the contact.
    # Preserve that measurement and check the new four sets independently.
    rhythms={tuple(r[-2:]):r for r in tables['Rythmes'][3]}
    for key in TERRAIN|RELEVE:
        assert after[key][4:11]==[MIRROR_D,7,1,6,6,10,4]
        assert rhythms[key][8:10]==[3 if key[0]=='core__liquid_ocelot' else 4,4]
    book.close()


def main():
    if sys.argv[1]=='--verifier-avant':
        check_previous(sys.argv[2])
        return
    tables,stats,count,coverage=build(Path(sys.argv[1]))
    data=make_book(tables,stats,count,coverage)
    # Includes command coverage and the historical appearance comparisons.
    assert len(data)<3_700_000, len(data)
    check(data,tables,stats,coverage)
    print(stats,count,'PNG',len(data),'octets',flush=True)
    _,_,_,gain,now,total,_,rest=tables['Par commande'][3][0]
    print(now,'/',total,'commandes à trois dessins ou plus,',gain,'gains et',rest,'commandes à enrichir')
    phases_table=tables['Phases'][3]
    print(len(phases_table),'commandes mesurées pendant',sum(r[9] for r in phases_table),'images par sens,',
          sum(r[10] in SPECIALS for r in phases_table),'spéciales et',
          sum(r[10] not in SPECIALS for r in phases_table),'commandes de base à trois poses')
    print(len(tables['Évolution'][3]),'comparaisons du corps,',
          sum(row[4]==YES for row in tables['Pièces'][3]),'assemblages avec consignes')
    print(len(tables['Dernier lot'][3]),'apparences de plus avec gestes depuis 5d1cca12,',
          len(tables['Profils complets'][3]),'apparences des',len(cimes.PROFILES),'incarnations intégralement couvertes,',
          stats[-1][-1]-41237,'dessins hors repos supplémentaires dans Dité et les châssis')
    for row in coverage:
        print(*row)
    if '--check' in sys.argv:
        assert data==OUT.read_bytes()
    else:
        with NamedTemporaryFile(dir=HERE,suffix='.tmp',delete=False) as fp:
            fp.write(data)
        Path(fp.name).replace(OUT)


if __name__=='__main__':
    main()
