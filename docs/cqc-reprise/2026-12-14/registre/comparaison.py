"""Independent comparison between two completed workbooks, including all 322 deferred choices."""
from collections import Counter
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from subprocess import check_output
import sys
import json

from openpyxl import load_workbook
from PIL import Image

import cimes
import eclat
from bilan import ADDITIONS, ARCHIVE, ARSENAL, REPLIES
from registre import POSES, REVISIONS, FENRIR, NEW_ART, ONDE_EXTRAS, OUT, RECONNECTED, SOMMET, YES
from poses import DOG, RAIDEN, RESTORED, UTILITY

RELIEF_REF='935082f369b76e7ac04828d1543a58122a1c179c'
SOMMET_REF='de58a90de0f820facf51db2a7336430f114d200f'
CIMES_REF='d9a49547c1c29de4ca8944ef60431b8b697d5e4f'
ASCENSION_REF='738f070a003c4711198ab40b27c03ad05ba7f922'
CRETE_REF='29b9474f60758fd3708f4e183e2737d5827e2c8c'
POSES_REF='2c1d20224744869d415baed48bbffb53a034b3b6'
FRONT_REF='c4f24c4b0cff64c4fc2c55fbd0540c5884368610'
ELAN_REF='c4d54c62b626b7d6e5f88cca44b07f91df8d2e59'
CAP_REF='9dd7e9b8a7ed7b96fef1b1451718f6952bd8a814'
RIVE_REF='2794e5f06f1194800a2bc3da3564d6b4c0a9659b'
ARC_REF='18fea19fbec64f58396882485871baea5489d4fc'
DELTA_REF='e21c711cfdd24263a8364ed6a9bee761db094454'
ONDE_REF='5f578e697e2da8f43aa32ccdcf06d8aeec0bc2f4'
FLUX_REF='d68d9c1162495bdbbcdfd24bf0cf1dfa6b114ed8'
ECLAT_REF='4f15d2ed4590760c8bf7990093258772e2b242ee'
PRISME_REF='2d58224ffc4983cf72172b6ea020c0b0e72b99c8'
SILLAGE_REF='cecf5f785457051fdf27c8d9e7a72dfd8cadd7fb'
RESSAC_REF='7becf4adf7b9725e839c19b6336dc609db40738c'
BALISE_REF='335809b02571dc4e3077df843d03bac0de57b37d'
VIGIE_REF='67e7df92861f5d345fc581b44fa53be26b0c1102'
PHARE_REF='6913eaeaf92c3f2005561f4aea3cd44cb3ab4534'
ESSOR_REF='e89aadf2d1469543b39f8a99d6db4292eb8dcbaa'
ENVOL_REF='0493bc774eaec66c0de1103bc082b0f20aa364dd'
BASTION_REF='2b65bb753e8673f5f50bb7bfaf82550378d80f2f'
RELAIS_REF='8dda7013cd5844ddb1d46b9a0d8693cde472e344'
BINOME_REF='1f9f446584977ed8f054fd0e9f4d3013e6608076'
ESCALE_REF='00674e5dbae908784d250c9d3fe008931d2bb4e4'
ESSAIM_REF='219211f4a5935719ab8116d19992edecadfdfc75'
HORDE_REF='7264f42ad8f1af3b08a524a9d5ef3f6fb12d9d79'
INSIGNE_REF='3a2e1aca8ca3b05ae77d776c539a04d5f212aec3'
ARMATURE_REF='78cfc137e052dbb458b77a905de47dfb5dce79ec'
SOIREE_REF='ca3fd0f63b6f4de03bae4687848d92c9de0822ae'
FURRY_REF='d51b1202999f6bb6b3824c74582e6003ea06b7bb'
RETRO_REF='5d1cca1240a902b0c3f9fff166875984790bbde7'
DITE_REF='7bf6c0a171a8451511f4a3ef23c01e1936b789b8'
RYTHMES_REF='bf05326441471e9dbc1fa4b0bcd11eeb7b0603d9'
DIGESTS={RYTHMES_REF:'9be3cf05782f98c40f3d7f10041fec88948388b13c2b5f667be5e63d461135a4',
         DITE_REF:'54dd114d1fb91e57ef96aa6745d56af09953bdd87f59c7d835fa1f2f9cffa7df',
         RETRO_REF:'d4540a26df0c58a0a9a9ec79c6ef0017e0df73046e9cc49a4e26454807c60738',
         FURRY_REF:'0db04289f76887eac1f970c79130b8de9c5e9a24aee5b92fa83aeb256f8ba21a',
         SOIREE_REF:'315ed9428f179c97fe6042eaee1286afc3d4f2b8399cf0840ccbee3e168d2adc',
         ARMATURE_REF:'f81b333be8def84ff9345e6fbf15459312cb410f4e6eb9ee78ba30d2d2b58bfb',
         INSIGNE_REF:'4c24f92846b245906fb771b630d4cb30db8af612666ed9ad7e7b3e79612cdbc1',
         HORDE_REF:'100afd9007abd68db057542fe5256fd89202e643f5ca68aae228bc6c571930de',
         ESSAIM_REF:'57357a3a6813f04126efa0bb8d984b99b3472c99dd78e1c9593de8cfd4c29488',
         ESCALE_REF:'0eb99da7952526598f69bc6b40ae03496f2719e2490fc81cdf7814e8c6d2d9bd',
         BINOME_REF:'8712508f79e16bcf79a2fcf25c59ea3856ea0104b30df9170d682f608f76ca81',
         RELAIS_REF:'a4c6a3d2c1c733ccd8e84dbd1269d629459b73f77f6900d44de7ba1796ef780c',
         BASTION_REF:'4630f4c3a5d36d16cd4ca45febdb9a16e62d7ab3742f2297be5c0f5b797ad188',
         ENVOL_REF:'d5a5916299730c8da0c35a99ff8456de6b0c1478cbf8623c09a3ce4d512ea5bc',
         ESSOR_REF:'5ca5213b9bd16ce9d233b552854b62be05799b07f2bb97f74381eef316ffaf1d',
         PHARE_REF:'f946ed2ab7c4f8e53a5dd8792ffe90f8978c5b6d6e4a009d51662551b9ebe72a',
         VIGIE_REF:'4ecbe1f3a3d578d291f3ea49e02ab06ca18ff68d2f7d225ae3e3b08dcfa9524d',
         BALISE_REF:'36a103e7d2e63711bc985eedfa26875f6a6db9be975c234a022216b8f4ea5efe',
         RESSAC_REF:'fe0646521d7b5ae6837540f3ee41f66ce49fb53cf856639777f1a4f352193dc3',
         SILLAGE_REF:'323da8a38499f602578104470f1cbf305937e5926ad46112c83343c4226177e7',
         PRISME_REF:'65ad52498b9d7066027fbacac4fc36fa225d08edbeefa1640c7bc1f9148bec90',
         ECLAT_REF:'c405231d12e15480d3ca562bbd7300e9462ed61c43c7a863ba91630db26c52c7',
         FLUX_REF:'802b8c60f563ebc2d9e19b99aff187501eec3b3897fbc59b286b27721b651153',
         ONDE_REF:'1fcc9c96ba60be00c4d145f17b29dee031cbb7f56b5b6d9e1bb2f6eb872cc65a',
         DELTA_REF:'16feca6c91bda224191bff2e3382c4284892c6ebfcf4d2e93454b3597b3ac990',
         ARC_REF:'bc3458f60dcca99c87b165cddb887c74677df042b348cee798d907dd020474bd',
         RIVE_REF:'cd62aa46b5ced2a13061f896f418f826bc927401a37c9493ee03b972f181546d',
         CAP_REF:'2c6128e6caf584cbc57bdd17e37d33d73016304d4f00fc654cff897054d8c9f1',
         ELAN_REF:'b173436cc2184c685c55f146d07f47c090b95b7f5d4f3a76ec93768017ca0157',
         FRONT_REF:'88b49e0161c3b0c3fab54c9dd66c918503169fb043e6ee729c2022f6569799cb',
         POSES_REF:'b043d3cf766e1ece2f8a51ce40921c374c0f1243060a72cf52c2c799ecf5e36f',
         CRETE_REF:'2fc4115c1a81d561c6eb1ea7b303e79dbd111f7cdb26a950ebefae169fc237ce',
         RELIEF_REF:'083d3525c8cc198f929fcc4cec2faab785d4ac7ec5641594ad858f5593dd72fc',
         SOMMET_REF:'592dcefcff8f33b0cd3a678ae2c592d7b5589ef5e269051eb097a0a33e22f13d',
         CIMES_REF:'d049dece668aed5a112c24a297dc0055d3dc84c79eb0fa8c6ecd68add95cae35',
         ASCENSION_REF:'88dc9dd505d786fa632a30f25eebd8d04738f27aeebc1fe95931cd1fc102fc85'}
BOOK='docs/cqc-reprise/2026-12-14/registre/CQC-Animations-20261214.xlsx'
ROOT=OUT.parents[4]


def read_before(path,revision=RETRO_REF):
    data=Path(path).read_bytes() if path else git_file(BOOK,revision)
    assert sha256(data).hexdigest()==DIGESTS[revision]
    return load_workbook(BytesIO(data),read_only=True,data_only=True)


def git_file(path,revision=RELIEF_REF):
    return check_output(['git','--no-lazy-fetch','show',revision+':'+path],cwd=ROOT)


def rows(book,name):
    return list(book[name].iter_rows(min_row=4,values_only=True))


def index(book,name):
    records=rows(book,name)
    keyed={row[-2:]:row for row in records}
    assert len(keyed)==len(records),name
    return keyed


def compare_sommet(old,new,verify_sources):
    assert set(new.sheetnames)==set(old.sheetnames)|{'Lot Signal','Poses complétées','Utilitaires'}
    assert rows(new,'Lot Signal')==rows(old,'Lot précédent')
    assert rows(new,'Lot précédent')==rows(old,'Dernier lot')
    assert rows(new,'Hors sélection')==rows(old,'Hors sélection')
    batch=index(new,'Dernier lot')
    assert batch.keys()==SOMMET
    old_slots=index(old,'Tenues')
    new_slots=index(new,'Tenues')
    assert old_slots.keys()==new_slots.keys() and len(new_slots)==3437
    deferred={k for k,v in old_slots.items() if v[12]=='À la demande'}
    assert len(deferred)==322 and deferred.isdisjoint(batch)
    utilities=index(new,'Utilitaires')
    assert utilities.keys()==UTILITY and deferred&UTILITY==RAIDEN
    assert {k for k,v in old_slots.items() if v[11]==YES and v[9]==9}==UTILITY
    assert all(v[9]==10 for v in new_slots.values() if v[11]==YES)
    score=next(r[-2].split() for r in rows(new,'Intentions') if r[-1]=='core__raiden')
    for name in ('Tenues','Poses','Commandes','Rituels','Pièces'):
        before=old_slots if name=='Tenues' else index(old,name)
        after=new_slots if name=='Tenues' else index(new,name)
        assert before.keys()<=after.keys()
        assert all(before.get(k)==after.get(k) for k in deferred-RAIDEN),name
        changed={k for k,row in after.items() if before.get(k)!=row}
        expected={'Poses':NEW_ART|RESTORED,'Commandes':NEW_ART|{DOG}|UTILITY,
                  'Tenues':(SOMMET-{FENRIR})|RESTORED|UTILITY,
                  'Rituels':(SOMMET-{FENRIR})|RESTORED|RAIDEN,'Pièces':{FENRIR}}[name]
        assert changed==expected,(name,changed^expected)
        if name=='Commandes':
            for k in UTILITY:
                assert before[k][4:6]==(9,1) and after[k][4:6]==(10,0)
                assert before[k][6:15]==after[k][6:15]
                assert before[k][15]=='R' and after[k][15]==utilities[k][8]
        if name=='Rituels':
            for k in RAIDEN:
                modified={i for i in range(10) if before[k][4+i]!=after[k][4+i]}
                assert modified=={i for i,track in enumerate(score) if 'u' in track.lower()}
                assert all('Recharge' in after[k][4+i] for i in modified)
        print(name,len(changed),'lignes mises à jour')
    for k,r in utilities.items():
        assert r[4:6]==(old_slots[k][9],new_slots[k][9])
        assert old_slots[k][:9]==new_slots[k][:9]
        for col in (10,13):
            file='public/cqc/'+r[col]
            path=(ROOT/file).resolve()
            assert (ROOT/'public/cqc').resolve() in path.parents
            assert sha256(path.read_bytes()).hexdigest()==r[col+1]
            if verify_sources:
                assert sha256(git_file(file)).hexdigest()==r[col+1]
    for k,row in batch.items():
        a,b=old_slots[k],new_slots[k]
        assert a[:3]==row[:3]==b[:3]
        assert row[3:6]==(a[5],b[5],b[7]-a[7])
        assert a[6]==b[6] and a[12]==b[12]
        if k==FENRIR:
            assert row[28]==YES and row[5]==0
            continue
        assert row[12]==10 and b[11]==YES
        for file_col in (23,25):
            pairs=zip(row[file_col].splitlines(),row[file_col+1].splitlines(),strict=True)
            for filename,digest in pairs:
                file='public/cqc/'+filename
                path=(ROOT/file).resolve()
                assert (ROOT/'public/cqc').resolve() in path.parents
                assert sha256(path.read_bytes()).hexdigest()==digest
                if verify_sources and (file_col==23 or k in RECONNECTED):
                    assert sha256(git_file(file)).hexdigest()==digest
    assert index(new,'À animer').keys()==index(old,'À animer').keys()-SOMMET
    completed=index(new,'Poses complétées')
    assert completed.keys()==RESTORED and batch.keys().isdisjoint(completed)
    prior=index(old,'Poses')
    for k,r in completed.items():
        a,b=old_slots[k],new_slots[k]
        assert a[11]==b[11]==YES and a[6]==b[6]
        assert r[4:9]==(a[8],b[8],a[5],b[5],b[5]-a[5])
        if k==DOG:
            assert prior[k][5]=='1 / R'
        else:
            assert prior[k][8:10]==('—','—')
        for file_col in (10,13):
            file='public/cqc/'+r[file_col]
            path=(ROOT/file).resolve()
            assert (ROOT/'public/cqc').resolve() in path.parents
            assert sha256(path.read_bytes()).hexdigest()==r[file_col+1]
            if verify_sources:
                assert sha256(git_file(file)).hexdigest()==r[file_col+1]
            with Image.open(path) as image:
                cells=[]
                for bounds in r[file_col+2].splitlines():
                    x,y,w,h=map(int,bounds.split(' · '))
                    cells.append((1+int(4*(y+h/2)/image.height),1+int(4*(x+w/2)/image.width)))
                expected=[(3,2) if file_col==13 else (1,2)] if k==DOG else [(4,2),(4,3)]
                assert cells==expected,(k,file,cells)
    for name in ('Avancement','Par profil'):
        def by_group(book):
            return {r[:2] if name=='Avancement' else r[-1]:r for r in rows(book,name)}
        earlier,later=by_group(old),by_group(new)
        for key in earlier.keys()&later.keys():
            if name=='Avancement' and key[0] in ('Direction','Support'):
                continue
            assert earlier[key][4:6]==(later[key][2],later[key][5]),(name,key)
    print('Comparaison terminée, 318 choix à la demande inchangés et 4 variantes de Raiden corrigées')


HISTORY_WITH_PHASES={
    CAP_REF:('Cap',cimes.THROUGH_CAP,cimes.RIVE_PROFILES,cimes.RIVE),
    RIVE_REF:('Rive',cimes.THROUGH_RIVE,cimes.ARC_PROFILES,cimes.ARC),
    ARC_REF:('Arc',cimes.THROUGH_ARC,cimes.DELTA_PROFILES,cimes.DELTA),
    DELTA_REF:('Delta',cimes.THROUGH_DELTA,cimes.ONDE_PROFILES,cimes.ONDE),
    ONDE_REF:('Onde',cimes.THROUGH_ONDE,cimes.FLUX_PROFILES,cimes.FLUX),
    ECLAT_REF:('Flux',cimes.THROUGH_FLUX,cimes.PRISME_PROFILES,cimes.PRISME),
    PRISME_REF:('Prisme',cimes.THROUGH_PRISME,cimes.SILLAGE_PROFILES,cimes.SILLAGE),
    SILLAGE_REF:('Sillage',cimes.THROUGH_SILLAGE,cimes.RESSAC_PROFILES,cimes.RESSAC),
    RESSAC_REF:('Ressac',cimes.THROUGH_RESSAC,cimes.BALISE_PROFILES,cimes.BALISE),
    BALISE_REF:('Balise',cimes.THROUGH_BALISE,cimes.VIGIE_PROFILES,cimes.VIGIE),
    VIGIE_REF:('Vigie',cimes.THROUGH_VIGIE,cimes.PHARE_PROFILES,cimes.PHARE),
    PHARE_REF:('Phare',cimes.THROUGH_PHARE,cimes.ESSOR_PROFILES,cimes.ESSOR),
    ESSOR_REF:('Essor',cimes.THROUGH_ESSOR,cimes.ENVOL_PROFILES,cimes.ENVOL),
    ENVOL_REF:('Envol',cimes.THROUGH_ENVOL,cimes.BASTION_PROFILES,cimes.BASTION),
    BASTION_REF:('Bastion',cimes.THROUGH_BASTION,cimes.RELAIS_PROFILES,cimes.RELAIS),
    RELAIS_REF:('Relais',cimes.THROUGH_RELAIS,cimes.BINOME_PROFILES,cimes.BINOME),
    BINOME_REF:('Binôme',cimes.THROUGH_BINOME,cimes.ESCALE_PROFILES,cimes.ESCALE),
    ESCALE_REF:('Escale',cimes.THROUGH_ESCALE,cimes.ESSAIM_PROFILES,cimes.ESSAIM),
    ESSAIM_REF:('Essaim',cimes.THROUGH_ESSAIM,{},cimes.HORDE),
    HORDE_REF:('Horde',cimes.THROUGH_ESSAIM,{},cimes.INSIGNE),
    INSIGNE_REF:('Insigne',cimes.THROUGH_ESSAIM,cimes.ARMATURE_PROFILES,cimes.ARMATURE),
    ARMATURE_REF:('Armature',cimes.THROUGH_ARMATURE,{},cimes.SOIREE),
    SOIREE_REF:('Soirée',cimes.THROUGH_ARMATURE,{},cimes.FURRY),
    FURRY_REF:('Furry',cimes.THROUGH_ARMATURE,cimes.RETRO_PROFILES,cimes.RETRO),
    RETRO_REF:('Rétro',cimes.THROUGH_RETRO,cimes.DITE_PROFILES,cimes.DITE)}


def compare_revisions(old,new,verify_sources):
    # Preserve the page hashes at delivery in Lot Prisme and compare the
    # actual crops, including the anchor, for the five unrevised states.
    before=index(old,'Dernier lot')
    revised=index(new,'Retouches')
    assert revised.keys()==REVISIONS.keys()
    script='public/cqc/src/cqc-releve-actions.js'
    def pages(source):
        start=source.decode().split('window.CQC_PRISME_ACTIONS = ',1)[1]
        data,_=json.JSONDecoder().raw_decode(start)
        return {(r['uid'],r['id']):r for r in data}
    latest=pages((ROOT/script).read_bytes())
    assert latest.keys()==before.keys()
    if verify_sources:
        original=pages(git_file(script,PRISME_REF))
        assert {k for k in latest if latest[k]!=original[k]}==revised.keys()
    for key,(track,old_hash) in REVISIONS.items():
        row=revised[key]
        current=latest[key]['sheet']
        file='public/cqc/'+current['file']
        assert row[:3]==before[key][:3]
        assert row[3:8]==(POSES[track],0,current['file'],old_hash,current['sha256'])
        assert row[5:7]==before[key][25:27] and row[6]!=row[7]
        raw=(ROOT/file).read_bytes()
        assert sha256(raw).hexdigest()==row[7]
        if not verify_sources:
            continue
        previous=original[key]['sheet']
        assert previous['file']==current['file'] and previous['sha256']==old_hash
        source=git_file(file,PRISME_REF)
        assert sha256(source).hexdigest()==old_hash
        def cells(content,sheet):
            with Image.open(BytesIO(content)) as image:
                rgba=image.convert('RGBA')
            for state,cell in sheet['cells'].items():
                x,y,w,h=(cell[k] for k in ('x','y','w','h'))
                yield state,(cell,rgba.crop((x,y,x+w,y+h)).tobytes())
        a,b=dict(cells(source,previous)),dict(cells(raw,current))
        assert a.keys()==b.keys()==set(cimes.TRACKS)
        assert {state for state in a if a[state]!=b[state]}=={track}
        assert a[track][1]!=b[track][1]
    print('Deux poses remplacées dans Prisme, sans gain de couverture')


def compare(old,new,verify_sources,revision=RETRO_REF):
    if revision==SOMMET_REF:
        assert set(new.sheetnames)==set(old.sheetnames)|{'Lot Relief','Profils complets'}
        retained={'Lot Relief':'Lot précédent','Lot précédent':'Dernier lot'}
        previous,added={},cimes.FIRST
        expected=cimes.CIMES
    elif revision==CIMES_REF:
        assert set(new.sheetnames)==(set(old.sheetnames)-{'Lot précédent'})|{'Lot Sommet','Lot Cimes'}
        retained={'Lot Relief':'Lot Relief','Lot Sommet':'Lot précédent','Lot Cimes':'Dernier lot'}
        previous,added=cimes.FIRST,cimes.ASCENDED
        expected=cimes.ASCENSION
    elif revision==POSES_REF:
        assert set(new.sheetnames)==set(old.sheetnames)|{'Lot Crête'}
        retained={sheet:sheet for sheet in ('Lot Relief','Lot Sommet','Lot Cimes','Lot Ascension')}
        retained['Lot Crête']='Dernier lot'
        previous,added=cimes.PREVIOUS,cimes.LATEST
        expected=cimes.FRONT
    elif revision in HISTORY_WITH_PHASES:
        suffix,previous,added,expected=HISTORY_WITH_PHASES[revision]
        promoted={f'Lot {suffix}':'Dernier lot',f'Phases {suffix}':'Phases'}
        extras={'Retouches'} if revision==PRISME_REF else set()
        assert set(new.sheetnames)==set(old.sheetnames)|set(promoted)|extras
        retained={name:name for name in old.sheetnames if name.startswith(('Lot ','Phases '))}
        retained.update(promoted)
        if revision==PRISME_REF:
            compare_revisions(old,new,verify_sources)
        if revision in (SILLAGE_REF,RESSAC_REF,BALISE_REF,VIGIE_REF,PHARE_REF,ESSOR_REF,ENVOL_REF,BASTION_REF,RELAIS_REF,BINOME_REF,ESCALE_REF,ESSAIM_REF,HORDE_REF,INSIGNE_REF,ARMATURE_REF,SOIREE_REF,FURRY_REF,RETRO_REF):
            retained['Retouches']='Retouches'
        if revision in (ECLAT_REF,PRISME_REF,SILLAGE_REF,RESSAC_REF,BALISE_REF,VIGIE_REF,PHARE_REF,ESSOR_REF,ENVOL_REF,BASTION_REF,RELAIS_REF,BINOME_REF,ESCALE_REF,ESSAIM_REF,HORDE_REF,INSIGNE_REF,ARMATURE_REF,SOIREE_REF,FURRY_REF,RETRO_REF):
            retained['Éclat']='Éclat'
    elif revision==ELAN_REF:
        assert set(new.sheetnames)==set(old.sheetnames)|{'Lot Élan','Phases Élan'}
        retained={sheet:sheet for sheet in ('Lot Relief','Lot Sommet','Lot Cimes','Lot Ascension','Lot Crête','Lot Front')}
        retained.update({'Lot Élan':'Dernier lot','Phases Élan':'Phases'})
        previous,added=cimes.THROUGH_ELAN,cimes.CAP_PROFILES
        expected=cimes.CAP
    elif revision==FRONT_REF:
        assert set(new.sheetnames)==set(old.sheetnames)|{'Lot Front','Phases'}
        retained={sheet:sheet for sheet in ('Lot Relief','Lot Sommet','Lot Cimes','Lot Ascension','Lot Crête')}
        retained['Lot Front']='Dernier lot'
        previous,added=cimes.THROUGH_FRONT,cimes.ELAN_PROFILES
        expected=cimes.ELAN
    else:
        assert revision==ASCENSION_REF
        assert set(new.sheetnames)==set(old.sheetnames)|{'Lot Ascension'}
        retained={sheet:sheet for sheet in ('Lot Relief','Lot Sommet','Lot Cimes')}
        retained['Lot Ascension']='Dernier lot'
        previous,added=cimes.PRIOR,cimes.NEW
        expected=cimes.CRETE
    with_catalogue=revision in (POSES_REF,FRONT_REF,ELAN_REF) or revision in HISTORY_WITH_PHASES
    if not with_catalogue:
        retained['Hors sélection']='Hors sélection'
    for sheet in ('Lot Signal','Intentions','Pièces','Utilitaires','Poses complétées'):
        assert rows(old,sheet)==rows(new,sheet),sheet
    for current,prior in retained.items():
        assert rows(new,current)==rows(old,prior),current
    # Envol shortens the in-game label only. Preserve the wording of the original request.
    renamed={('archive__man_on_fire','official--extinguished'):
             ('État non enflammé — pose statique de présentation','État non enflammé')} if revision==ESSOR_REF else {}
    batch=index(new,'Dernier lot')
    assert batch.keys()==expected
    old_slots=index(old,'Tenues')
    new_slots=index(new,'Tenues')
    assert old_slots.keys()==new_slots.keys() and len(old_slots)==(3440 if with_catalogue else 3437)
    deferred={k for k,v in old_slots.items() if v[12]=='À la demande'}
    assert len(deferred)==322 and not deferred.intersection(batch)
    for sheet in ('Tenues','Poses','Commandes','Rituels','Évolution'):
        before=old_slots if sheet=='Tenues' else index(old,sheet)
        after=new_slots if sheet=='Tenues' else index(new,sheet)
        assert before.keys()<=after.keys(),sheet
        assert all(before.get(k)==after.get(k) for k in deferred),sheet
        modified={k for k,v in after.items() if before.get(k)!=v}
        assert modified==batch.keys(),(sheet,modified^batch.keys())
        print(sheet,len(modified),'lignes mises à jour')
    if revision==ASCENSION_REF:
        # The Pain's four archived costumes used to play guard twice on selection.
        # Confirm that the two instructions still produce distinct postures.
        rituals=index(new,'Rituels')
        pain=[r[4] for k,r in rituals.items() if k[0]=='core__pain' and k in expected]
        assert pain==['Accroupi → Garde · 2']*4,pain
    if revision==ARC_REF:
        # Guard and utility previously collapsed into one frame in Null's selection.
        rituals=index(new,'Rituels')
        null=[r[4] for k,r in rituals.items() if k[0]=='core__null_mpo' and k in expected]
        assert null==['Garde → Accroupi · 2']*5,null
    assert index(new,'À animer').keys()==index(old,'À animer').keys()-batch.keys()
    # Only requests with a playable mapping contribute to the P50 figures.
    if with_catalogue:
        ledger=index(old,'Catalogue P50')
        current=index(new,'Catalogue P50')
        assert len(ledger)==len(current)==2987 and ledger.keys()==current.keys()
        requested={k:r[2] for k,r in ledger.items()}
        if revision==POSES_REF:
            assert expected-requested.keys()=={('core__teliko','official--original-archives')}
        elif revision==RETRO_REF:
            assert len(expected)==370 and len({uid for uid,_ in expected})==188
            assert expected-requested.keys()==cimes.DITE_EXTRAS
            assert all(requested[k]=='OC' for k in expected-cimes.DITE_EXTRAS)
            assert expected=={r[-2:] for r in rows(old,'À animer')}
            assert Counter(old_slots[k][4] for k in expected)=={'D et G':11,'Droite + reflet':359}
            assert not rows(new,'À animer')
        elif revision==FURRY_REF:
            assert len(expected)==len({uid for uid,_ in expected})==187
            assert expected-requested.keys()==cimes.RETRO_EXTRAS
            assert all(requested[k]=='OC' for k in expected-cimes.RETRO_EXTRAS)
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[4]=='Rétro'}
            assert Counter(old_slots[k][4] for k in expected)=={'D et G':1,'Droite + reflet':186}
            assert not any(r[4] in ('Rétro','Furry','Tenue de soirée','Metal Gear','Zombie','Officielle ou adaptée') for r in rows(new,'À animer'))
        elif revision==SOIREE_REF:
            assert len(expected)==len({uid for uid,_ in expected})==189
            assert expected-requested.keys()==cimes.FURRY_EXTRAS
            assert all(requested[k]=='OC' for k in expected-cimes.FURRY_EXTRAS)
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[4]=='Furry'}
            assert Counter(old_slots[k][4] for k in expected)=={'D et G':3,'Droite + reflet':186}
            assert not any(r[4] in ('Furry','Tenue de soirée','Metal Gear','Zombie','Officielle ou adaptée') for r in rows(new,'À animer'))
        elif revision==ARMATURE_REF:
            assert len(expected)==191 and len({uid for uid,_ in expected})==188
            assert expected-requested.keys()==cimes.SOIREE_EXTRAS
            assert all(requested[k]=='OC' for k in expected-cimes.SOIREE_EXTRAS)
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[4]=='Tenue de soirée'}
            assert Counter(old_slots[k][4] for k in expected)=={'D et G':2,'Droite + reflet':189}
            assert not any(r[4] in ('Tenue de soirée','Metal Gear','Zombie','Officielle ou adaptée') for r in rows(new,'À animer'))
        elif revision==INSIGNE_REF:
            assert len(expected)==len({uid for uid,_ in expected})==190
            assert expected-requested.keys()==cimes.ARMATURE_EXTRAS
            assert all(requested[k]=='OC' for k in expected-cimes.ARMATURE_EXTRAS)
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[4]=='Metal Gear'}
            assert Counter(old_slots[k][4] for k in expected)=={'D et G':4,'Droite + reflet':186}
            assert not any(r[4] in ('Metal Gear','Zombie','Officielle ou adaptée') for r in rows(new,'À animer'))
        elif revision==HORDE_REF:
            assert len(expected)==202 and len({uid for uid,_ in expected})==29
            assert expected-requested.keys()==cimes.INSIGNE_EXTRAS
            assert all(requested[k]=='OF' for k in expected-cimes.INSIGNE_EXTRAS)
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[4]=='Officielle ou adaptée'}
            assert Counter(old_slots[k][4] for k in expected)=={'D et G':21,'Droite + reflet':178,'Gauche + reflet':3}
            assert not any(r[4] in ('Zombie','Officielle ou adaptée') for r in rows(new,'À animer'))
        elif revision==ESSAIM_REF:
            assert len(expected)==len({uid for uid,_ in expected})==190
            assert expected-requested.keys()==cimes.HORDE_EXTRAS
            assert all(requested[k]=='OC' for k in expected-cimes.HORDE_EXTRAS)
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[4]=='Zombie'}
            assert Counter(old_slots[k][4] for k in expected)=={'D et G':4,'Droite + reflet':186}
            assert not any(r[4]=='Zombie' for r in rows(new,'À animer'))
        elif revision==ESCALE_REF:
            assert len(expected)==6*len(added)==126
            assert all(requested[k]=='OC' for k in expected)
            assert {k for k in expected if old_slots[k][4]=='D et G'}=={
                ('pass40__raiden_r00',skin) for skin in ('metalgear','survive','zombie')}
            assert sum(old_slots[k][4]=='Droite + reflet' for k in expected)==123
            profiles=rows(old,'Par profil')
            first={r[-1] for r in profiles if r[4:6]==(1,7)}
            assert len(first)==21 and added.keys()<=first
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[-2] in added}
        elif revision==BINOME_REF:
            assert len(expected)==6*len(added)==48
            assert all(requested[k]=='OC' and old_slots[k][4]=='Droite + reflet' for k in expected)
            profiles=rows(old,'Par profil')
            first={r[-1] for r in profiles if r[4:6]==(1,7)}
            assert len(first)==29 and added.keys()<=first
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[-2] in added}
        elif revision in (BASTION_REF,RELAIS_REF):
            if revision==RELAIS_REF:
                extras,oc,total=cimes.BINOME_EXTRAS,12,11
            else:
                extras,oc,total=cimes.RELAIS_EXTRAS,25,10
            assert expected-requested.keys()==extras
            assert Counter(requested[k] for k in expected & requested.keys())=={'OC':oc,'OF':5}
            profiles=rows(old,'Par profil')
            assert {r[-1] for r in profiles[:len(added)]}==added.keys()
            assert {r[-1] for r in profiles if r[4:6]==(2,total)}==added.keys()
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[-2] in added}
            assert all(old_slots[k][4]=='Droite + reflet' for k in expected)
        elif revision==ENVOL_REF:
            assert expected-requested.keys()==cimes.BASTION_EXTRAS
            assert Counter(requested[k] for k in expected & requested.keys())=={'OC':5,'OF':20}
            profiles=rows(old,'Par profil')
            assert profiles[0][-1]=='archive__captain' and profiles[0][4:6]==(7,34)
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[-2] in added}
            assert {k for k in expected if old_slots[k][4]=='Gauche + reflet'}==cimes.BASTION_EXTRAS
        elif revision==ESSOR_REF:
            assert expected-requested.keys()==cimes.ENVOL_EXTRAS
            assert Counter(requested[k] for k in expected & requested.keys())=={'OC':98,'OF':5}
            profiles=rows(old,'Par profil')
            assert {r[-1] for r in profiles if r[4:6]==(2,9)}==added.keys()
            assert {r[-1] for r in profiles[:15]}==added.keys()
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[-2] in added}
        elif revision==PHARE_REF:
            assert expected-requested.keys()==cimes.ESSOR_EXTRAS
            assert Counter(requested[k] for k in expected & requested.keys())=={'OC':46,'OF':3}
            profiles=rows(old,'Par profil')
            assert {r[-1] for r in profiles if r[7]==5}==cimes.ESSOR_SURVIVE.keys()
            assert profiles[0][-1]==cimes.SCOUT and profiles[0][4:6]==(3,13)
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[-2] in added}
        elif revision in (PRISME_REF,SILLAGE_REF,RESSAC_REF,BALISE_REF,VIGIE_REF):
            assert len(expected)==6*len(added) and all(requested[k]=='OC' for k in expected)
            prior={r[-1] for r in rows(old,'Par profil') if r[4:6]==(2,8)}
            assert len(prior)=={PRISME_REF:27,SILLAGE_REF:25,RESSAC_REF:23,BALISE_REF:19,VIGIE_REF:11}[revision] and {k[0] for k in expected}<=prior
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[-2] in added}
        elif revision==ECLAT_REF:
            assert len(expected)==120 and expected-requested.keys()=={('archive__seth','official--original-archives')}
            assert Counter(requested[k] for k in expected & requested.keys())=={'OC':119}
            prior={r[-1] for r in rows(old,'Par profil') if r[4:6]==(2,8)}
            assert len(prior)==47 and {k[0] for k in expected}<=prior
            assert expected=={r[-2:] for r in rows(old,'À animer') if r[-2] in cimes.PRISME_PROFILES}
        elif revision==ONDE_REF:
            assert len(expected)==20 and all(requested[k]=='OC' for k in expected)
            assert [r[-2:] for r in rows(old,'À animer')][:20]==list(cimes.FLUX_RESTS)
        elif revision==DELTA_REF:
            assert len(expected)==106 and expected-requested.keys()==ONDE_EXTRAS
            assert Counter(requested[k] for k in expected-ONDE_EXTRAS)=={'OC':71,'OF':26}
        elif revision==ARC_REF:
            assert len(expected)==80 and all(requested[k]=='OC' for k in expected)
        elif revision in (CAP_REF,RIVE_REF):
            assert len(expected)==30 and all(requested[k]=='OC' for k in expected)
        elif revision==ELAN_REF:
            assert len(expected)==33
            assert expected-requested.keys()=={('core__snake_acid','official--original-archives'),
                                                ('core__quiet','official--arrival-cloak')}
        else:
            assert expected<=requested.keys() and len(expected)==55
        for k,r in ledger.items():
            if k in expected:
                assert r[7:9]==('Repos seul','Non')
                label=r[6]
                if k in renamed:
                    source,label=renamed[k]
                    assert r[1]==r[6]==source
                assert current[k]==r[:6]+(label,'Poses multiples','Oui')+r[9:]
            else:
                assert current[k]==r
    else:
        catalogue=load_workbook(ARCHIVE,read_only=True,data_only=True)
        requested={r[5:7]:r[1] for r in rows(catalogue,'Catalogue') if r[8] and r[6]}
        catalogue.close()
    before,after=rows(old,'Demandes P50'),rows(new,'Demandes P50')
    assert [r[:5] for r in before]==[r[:5] for r in after]
    for i,kind in enumerate((None,'OC','OF')):
        added_count=sum(1 for k in batch if k in requested and (kind is None or requested[k]==kind))
        assert after[i][5]-before[i][5]==before[i][6]-after[i][6]==added_count
    if revision==CIMES_REF:
        assert expected-requested.keys()=={('core__snake','mgs3-officer-unmasked'),('core__snake','mgs3-camo-olive-drab')}
    if revision==ASCENSION_REF:
        assert expected-requested.keys()=={('core__pain','oc-metalgear-collection'),
                                           ('core__raiden_mgs2','official--ninja-substance')}
    for key,r in batch.items():
        a,b=old_slots[key],new_slots[key]
        assert a[:2]==b[:2] and b[:3]==r[:3]
        if key in renamed:
            assert (a[2],b[2])==renamed[key]
        else:
            assert a[2]==b[2]
        assert a[6]==b[6] and a[12]==b[12]
        assert a[5]==a[6] and a[7:10]==(0,0,0)
        drawings=6*len(cimes.paths(key))
        assert b[7:10]==(drawings,6,10) and b[11]==YES
        assert r[3:6]==(a[5],b[5],drawings) and r[12]==10
        assert r[25].splitlines()==cimes.paths(key)
        pairs=zip(r[23].splitlines(),r[24].splitlines(),r[29].splitlines(),strict=True)
        assert [[file,digest,list(map(int,rect.split(' · ')))] for file,digest,rect in pairs]==cimes.IDLES[key]
        for column in (23,25):
            for file,digest in zip(r[column].splitlines(),r[column+1].splitlines(),strict=True):
                path=(ROOT/'public/cqc'/file).resolve()
                assert (ROOT/'public/cqc').resolve() in path.parents
                if revision==ECLAT_REF and column==25 and key in REVISIONS:
                    assert sha256(git_file('public/cqc/'+file,PRISME_REF)).hexdigest()==digest
                else:
                    assert sha256(path.read_bytes()).hexdigest()==digest
                if verify_sources and column==23:
                    assert sha256(git_file('public/cqc/'+file,revision)).hexdigest()==digest
    covered=index(new,'Profils complets')
    profiles=previous|added
    assert covered.keys()=={k for k in new_slots if k[0] in profiles}
    assert {k for k,r in covered.items() if r[4]=='Nouveaux gestes'}==expected.intersection(covered)
    if previous:
        for key,r in index(old,'Profils complets').items():
            assert covered[key]==r[:4]+('Déjà animée',)+r[5:]
    assert {r[-1] for r in rows(old,'Par profil') if r[7]==0}==previous.keys()
    assert {r[-1] for r in rows(new,'Par profil') if r[7]==0}==profiles.keys()
    for sheet in ('Avancement','Par profil'):
        def groups(source):
            return {r[:2] if sheet=='Avancement' else r[-1]:r for r in rows(source,sheet)}
        earlier,later=groups(old),groups(new)
        for key in earlier.keys()&later.keys():
            if sheet=='Avancement' and key[0] in ('Direction','Support'):
                continue
            assert earlier[key][4:6]==(later[key][2],later[key][5]),(sheet,key)
    increments=Counter(uid for uid,_ in expected)
    assert all(row[3]==increments[row[-1]] for row in rows(new,'Par profil'))
    print(f'Comparaison avec {revision[:8]} terminée, 322 choix à la demande inchangés et '
          f'{len(covered)} apparences des profils complets')


def compare_idle(old,new):
    """Only the three unresolved requests can add choices to this release."""
    assert set(new.sheetnames)==(set(old.sheetnames)-{'Hors sélection'})|{'Catalogue P50'}
    for sheet in ('Dernier lot','Lot Ascension','Lot Cimes','Lot Sommet','Lot Relief','Lot Signal',
                  'Poses complétées','Utilitaires','Profils complets','Intentions','Rituels','Pièces','Réemplois'):
        assert rows(old,sheet)==rows(new,sheet),sheet
    for sheet in ('Tenues','Poses','Commandes','À animer','Évolution'):
        previous=index(old,sheet)
        current=index(new,sheet)
        assert current.keys()==previous.keys()|ADDITIONS,sheet
        for key,row in previous.items():
            assert row==current[key],(sheet,key)
        for key in ADDITIONS:
            if sheet=='Tenues':
                assert current[key][3:13]==('Repos seul','Droite + reflet',1,1,0,0,0,0,'Non','Archive')
            if sheet=='Commandes':
                assert current[key][3:16]==(0,0,10)+('R',)*10
    previous=rows(old,'Demandes P50')
    current=rows(new,'Demandes P50')
    assert current[0][1:7]==(2987,2986,1,0,424,2562)
    assert previous[1]==current[1][:8]
    assert previous[2][1:7]==(384,380,1,3,97,283)
    assert current[2][1:7]==(384,383,1,0,97,286)
    outside={r[-2:]:r[3] for r in rows(old,'Hors sélection')}
    assert outside=={**dict.fromkeys(REPLIES,'Sans pose'),ARSENAL:'Arsenal'}
    catalogue=load_workbook(ARCHIVE,read_only=True,data_only=True)
    reference={r[8:10]:r for r in rows(catalogue,'Catalogue') if r[8]}
    catalogue.close()
    ledger=rows(new,'Catalogue P50')
    assert len(ledger)==len(reference)==2987
    assert {r[9:11] for r in ledger}==reference.keys()
    for line in ledger:
        request=line[9:11]
        r=reference[request]
        assert line[:4]==(r[2],r[3],r[1],r[0])
        if request in REPLIES:
            assert line[-2:]==(request[0],REPLIES[request]) and line[4]=='Adaptation'
        else:
            assert line[-2:]==r[5:7] and line[4:6]==(r[0],r[4])
    print('Comparaison avec 29b9474f terminée, 3 437 choix inchangés et trois nouveaux dessins de repos')


def compare_eclat(old,new):
    assert set(new.sheetnames)==set(old.sheetnames)|{'Éclat','Phases Éclat'}
    summary=index(new,'Éclat')
    details={r[-3:]:r for r in rows(new,'Phases Éclat')}
    assert summary.keys()==eclat.KEYS and len(details)==72
    changed={'Tenues','Commandes','Évolution','Profils complets'}
    for name in old.sheetnames:
        if name not in changed|{'Synthèse','Phases','Phases Onde'}:
            assert rows(old,name)==rows(new,name),name
    for name in changed:
        before,after=index(old,name),index(new,name)
        assert before.keys()==after.keys()
        assert {k for k in before if before[k]!=after[k]}==eclat.KEYS,name
        for key,record in summary.items():
            a,b=before[key],after[key]
            if name=='Tenues':
                assert a[5:8]==(record[4],record[3],6) and b[5:8]==(record[5],record[3],12)
                assert b==a[:5]+(a[5]+6,a[6],12,6,10,10)+a[11:]
                assert sha256((ROOT/'public/cqc'/record[13]).read_bytes()).hexdigest()==record[14]
            elif name=='Commandes':
                assert a[3:6]==(7,10,0) and b[3:6]==(10,10,0)
                assert sum(v.endswith(' · 3') for v in a[6:16])==5
                assert sum(v.endswith(' · 3') for v in b[6:16])==7
            elif name=='Évolution':
                assert b==a[:7]+(a[7]+6,a[8],a[9]+6)+a[10:]
            else:
                assert b==a[:5]+(a[5]+6,6,10,10)+a[9:]
    expected=set()
    for sheet in ('Phases','Phases Onde'):
        for a,b in zip(rows(old,sheet),rows(new,sheet),strict=True):
            cmd,uid,skin=a[-3:]
            if (uid,skin) not in summary:
                assert a==b
                continue
            assert a[4:10]==tuple(eclat.BEFORE[uid,cmd])
            if cmd not in eclat.SLOTS:
                assert a==b
                continue
            expected.add(a[-3:])
            r=details[a[-3:]]
            assert r[:4]==a[:4]==b[:4] and r[4:7]==a[4:7] and r[7:10]==b[4:7]
            assert r[10:12]==(a[7],b[7]) and r[12]==a[9]==b[9]
    assert expected==details.keys()
    print('Comparaison avec d68d9c11 terminée, 12 tenues enrichies et 72 commandes, durées et couverture inchangées')


def compare_rythmes(old,new):
    """Count changes from the actual workbook cells, independently of the renderer."""
    assert set(new.sheetnames)==set(old.sheetnames)|{'Rythmes','Phases initiales','À enrichir'}
    summary=index(new,'Rythmes')
    changed=set()
    previous=index(old,'Commandes')
    current=index(new,'Commandes')
    assert current.keys()==previous.keys() and len(current)==3440
    for key,row in current.items():
        before=previous[key]
        if key not in summary:
            assert row==before,key
            continue
        def cells(line):
            return [int(value.split(' · ')[1]) for value in line[6:16]]
        assert row[:3]==before[:3] and row[4:6]==before[4:6]==(10,0)
        assert cells(row)==[3]*10 and set(cells(before))<={1,3}
        delta=[i for i,n in enumerate(cells(before)) if n==1]
        assert summary[key][8:10]==(before[3],row[3])
        assert summary[key][3:6]==(10-len(delta),len(delta),10)
        changed.update((key,i) for i in delta)
    assert len(changed)==3246 and len(summary)==504
    assert len({key[0] for key in summary})==95
    stable=['Poses','Pièces','Rituels','Phases Éclat','Intentions','Réemplois','Catalogue P50','Dernier lot']
    for sheet in stable+[name for name in old.sheetnames if name.startswith('Lot ')]:
        assert rows(old,sheet)==rows(new,sheet),sheet
    # The number of groups may change as the same three drawings can be
    # played in different orders. Keep the underlying appearances identical.
    prior=index(old,'Tenues')
    now=index(new,'Tenues')
    assert prior.keys()==now.keys()==current.keys()
    for key,row in now.items():
        assert prior[key][:10]+prior[key][11:]==row[:10]+row[11:],key
        if key not in summary:
            assert prior[key]==row,key
    audit=set()
    for sheet in new.sheetnames:
        if not sheet.startswith('Phases') or sheet=='Phases Éclat':
            continue
        lines=rows(new,sheet)
        assert all(r[7:9]==(3,'Non') for r in lines)
        pairs={(r[-2:],r[10]) for r in lines}
        assert len(pairs)==len(lines) and not audit.intersection(pairs)
        audit.update(pairs)
        if sheet=='Phases initiales':
            assert len(lines)==1500
            continue
        for a,b in zip(rows(old,sheet),lines,strict=True):
            assert a[:4]==b[:4] and a[5]==b[5] and a[8:]==b[8:]
            if a[7]==3:
                assert a==b
            else:
                assert a[7]==1 and a[-2:] in summary
                for pos in (4,6):
                    assert a[pos].rsplit(' · ',1)[1]==b[pos].rsplit(' · ',1)[1]
    assert len(audit)==27110
    print(len(audit),'commandes à trois poses dont',len(changed),'complétées sur',len(summary),'tenues')


def compare_native(old,new):
    """Recount gains from the two workbooks, without using the static command snapshot."""
    assert set(new.sheetnames)==set(old.sheetnames)|{'Par commande','Enchaînements'}
    commands=index(old,'Commandes')
    current=index(new,'Commandes')
    assert commands.keys()==current.keys() and len(current)==3440
    before=index(old,'À enrichir')
    history=index(new,'Enchaînements')
    remaining=index(new,'À enrichir')
    assert before.keys()==history.keys() and len(history)==678
    assert remaining.keys()<=history.keys()
    labels=next(old['Commandes'].iter_rows(min_row=3,values_only=True))[6:16]
    totals=Counter()
    for key,line in current.items():
        first=commands[key]
        if key not in history:
            assert first==line,key
            continue
        def counts(label):
            return [int(value.split()[0]) for value in label.split(' · ')[-1].split(' / ')]
        assert first[:3]==line[:3] and first[4:6]==line[4:6]==(10,0)
        gained=[]
        missing=[]
        for name,a,b in zip(labels,first[6:16],line[6:16],strict=True):
            left=counts(a)
            right=counts(b)
            if len(left)==1:
                left*=2
            if len(right)==1:
                right*=2
            assert all(y>=x for x,y in zip(left,right,strict=True)),(key,name,left,right)
            if min(left)<3<=min(right):
                gained.append(name)
            if min(right)<3:
                missing.append(name)
        row=history[key]
        assert row[:6]==before[key][:6] and row[10:12]==(first[3],line[3])
        assert row[6:10]==(len(gained),10-len(missing),len(missing),' · '.join(gained) or '—')
        assert row[5]+len(gained)+len(missing)==10
        assert (key in remaining)==bool(missing)
        if missing:
            assert remaining[key][:8]==(*row[:5],row[7],row[8],' · '.join(missing))
        totals.update(gained)
    summary=rows(new,'Par commande')
    assert summary[0][2:6]==(30077,totals.total(),30077+totals.total(),34140)
    assert sum(row[6] for row in remaining.values())==summary[0][7]==4063-totals.total()
    assert {r[1]:r[3] for r in summary if r[0]=='Commande'}=={name:totals[name] for name in labels}
    for axis in ('Type','Famille','Commande'):
        subset=[r for r in summary if r[0]==axis]
        for j in (2,3,4,5,7):
            assert sum(r[j] for r in subset)==summary[0][j]
    # Only the counts of image sets and utility labels can move in these rows.
    for name,start,end in [('Tenues',10,11),('Profils complets',8,9),('Utilitaires',8,10)]:
        previous=index(old,name)
        after=index(new,name)
        assert previous.keys()==after.keys()
        for key,row in previous.items():
            if key not in history:
                assert row==after[key],(name,key)
                continue
            assert row[:start]+row[end:]==after[key][:start]+after[key][end:],(name,key)
            assert after[key][end-1]==current[key][3],(name,key)
    for name in old.sheetnames:
        if name.startswith(('Lot ','Phases')) or name in ('Rythmes','Poses','Pièces','Rituels',
                'Intentions','Réemplois','Catalogue P50','Dernier lot','Poses complétées'):
            assert rows(old,name)==rows(new,name),name
    print(summary[0][4],'commandes à trois dessins ou plus,',totals.total(),'gains,',
          len(remaining),'tenues encore à enrichir et',len(rows(new,'Rythmes')),'tenues de Rythmes conservées')


if __name__=='__main__':
    reference=sys.argv[1] if len(sys.argv)>1 else None
    history={'--sommet':(RELIEF_REF,SOMMET_REF),'--cimes':(SOMMET_REF,CIMES_REF),
             '--ascension':(CIMES_REF,ASCENSION_REF),'--crete':(ASCENSION_REF,CRETE_REF),
             '--poses':(CRETE_REF,POSES_REF),'--front':(POSES_REF,FRONT_REF),'--elan':(FRONT_REF,ELAN_REF),
             '--cap':(ELAN_REF,CAP_REF),'--rive':(CAP_REF,RIVE_REF),'--arc':(RIVE_REF,ARC_REF),
             '--delta':(ARC_REF,DELTA_REF),'--onde':(DELTA_REF,ONDE_REF),'--flux':(ONDE_REF,FLUX_REF),
             '--eclat':(FLUX_REF,ECLAT_REF),'--prisme':(ECLAT_REF,PRISME_REF),
             '--sillage':(PRISME_REF,SILLAGE_REF),'--ressac':(SILLAGE_REF,RESSAC_REF),
             '--balise':(RESSAC_REF,BALISE_REF),
             '--vigie':(BALISE_REF,VIGIE_REF),
             '--phare':(VIGIE_REF,PHARE_REF),
             '--essor':(PHARE_REF,ESSOR_REF),
             '--envol':(ESSOR_REF,ENVOL_REF),
             '--bastion':(ENVOL_REF,BASTION_REF),
             '--relais':(BASTION_REF,RELAIS_REF),
             '--binome':(RELAIS_REF,BINOME_REF),
             '--escale':(BINOME_REF,ESCALE_REF),
             '--essaim':(ESCALE_REF,ESSAIM_REF),
             '--horde':(ESSAIM_REF,HORDE_REF),
             '--insigne':(HORDE_REF,INSIGNE_REF),
             '--armature':(INSIGNE_REF,ARMATURE_REF),
             '--soiree':(ARMATURE_REF,SOIREE_REF),
             '--furry':(SOIREE_REF,FURRY_REF),
             '--retro':(FURRY_REF,RETRO_REF),'--dite':(RETRO_REF,DITE_REF),
             '--rythmes':(DITE_REF,RYTHMES_REF)}
    revision,target=history.get(reference,(RYTHMES_REF,None))
    before=read_before(None if target else reference,revision)
    after=read_before(None,target) if target else load_workbook(OUT,read_only=True,data_only=True)
    try:
        if revision==RYTHMES_REF:
            compare_native(before,after)
        elif revision==DITE_REF:
            compare_rythmes(before,after)
        elif revision==FLUX_REF:
            compare_eclat(before,after)
        elif revision==CRETE_REF:
            compare_idle(before,after)
        elif reference=='--sommet':
            compare_sommet(before,after,True)
        else:
            compare(before,after,verify_sources=bool(target) or not reference,revision=revision)
    finally:
        before.close()
        after.close()
