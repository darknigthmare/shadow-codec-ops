"""Compare the neutral cells and playable sheets for Cimes, Ascension, Crête, Front, Élan, Cap, Rive, Arc, Delta, Onde, Flux, Prisme, Sillage, Ressac, Balise, Vigie, Phare, Essor, Envol, Bastion, Relais, Binôme, Escale, Essaim, Horde, Insigne, Armature, Soirée, Furry and Rétro."""
from collections import defaultdict
import csv
import json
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
THROUGH_FRONT=PREVIOUS | LATEST
ELAN_PROFILES={'core__sam':(5,11),'core__eva_mgs3':(4,9),'core__fortune':(4,9),
               'core__liquid_ocelot':(4,9),'roster50__otacon_mgs4':(4,9),'core__vamp_mgs4':(4,9),
               'core__monsoon':(3,7),'archive__paz':(5,12),'core__raiden':(9,22)}
THROUGH_ELAN=THROUGH_FRONT | ELAN_PROFILES
CAP_PROFILES={'core__johnny_mgs4':(4,10),'core__raiden_mgs4':(4,10),'core__snake_acid':(4,10),
              'core__solidus':(4,10),'core__quiet':(6,15)}
THROUGH_CAP=THROUGH_ELAN | CAP_PROFILES
RIVE_PROFILES=dict.fromkeys(('archive__big_mama','core__chris_jenner','archive__drebin',
                             'core__ed_mgs4','roster50__emma_mgs2','core__gene'),(3,8))
THROUGH_RIVE=THROUGH_CAP | RIVE_PROFILES
ARC_PROFILES=dict.fromkeys(('core__fox_mg2','archive__holly_white','core__raikov_mgs3',
                            'core__leone','roster50__zero_mgs3','roster50__meiling_mgs4'),(3,8))
THROUGH_ARC=THROUGH_RIVE | ARC_PROFILES
DELTA_PROFILES=dict.fromkeys((
    'roster50__naomi_mgs1','roster50__nastasha_mgs1','core__null_mpo','core__olga_ninja',
    'roster50__otacon_mgs2','roster50__paramedic_mgs3','core__pyro','core__python_mpo',
    'core__campbell_mpo','roster50__campbell_mg2','roster50__campbell_mgs4','roster50__sigint_mgs3',
    'archive__skull_face','core__hawk','core__fury','archive__zadornov'),(3,8))
THROUGH_DELTA=THROUGH_ARC | DELTA_PROFILES
ONDE_PROFILES={
    'core__venus':(4,11),'core__amanda_pw':(3,9),'archive__crying_beauty':(3,9),
    'roster50__mei_mgs1':(3,9),'core__snake_mpo':(3,9),'roster50__naomi_mgs4':(3,9),
    'core__raging_raven':(3,9),'core__screaming_mantis':(3,9),'core__snake_gb':(3,9),
    'core__fear':(3,9),'core__cunningham':(3,10),'core__fox':(3,10),'roster50__sunny_mgs4':(3,10),
    'core__venom':(10,34)}
THROUGH_ONDE=THROUGH_DELTA | ONDE_PROFILES
FLUX_PROFILES=dict.fromkeys(('core__bloody_brad','completion__dwarf_gekko_mgs4',
                             'completion__mk2_mgs4','archive__raiden_rising_proto'),(2,7))
FLUX_RIGS={(uid,skin) for uid in ('completion__dwarf_gekko_mgs4','completion__mk2_mgs4')
           for skin in ('original','retro-msx')}
THROUGH_FLUX=THROUGH_ONDE | FLUX_PROFILES
PRISME_PROFILES=dict.fromkeys((
    'roster50__granin_mgs3','roster50__doktor_mgr','roster50__madnar_mg2',
    'roster50__sokolov_mgs3','roster50__cecile_pw','archive__coldman',
    'roster50__miller_mg2','roster50__strangelove_pw','archive__seth',
    'archive__golab','completion__wiseman_acid2','completion__gary_murray',
    'archive__johnny_mgs1','roster50__campbell_mgs1','roster50__rose_mgs2',
    'roster50__rose_mgs4','completion44__gru_heavy_44','archive__haven_trooper',
    'completion44__pieuvre_armement_pmc_44','completion44__xof_trooper_44'),(2,8))
THROUGH_PRISME=THROUGH_FLUX | PRISME_PROFILES
SILLAGE_PROFILES=dict.fromkeys(('completion44__navy_seal_44','archive__scott_dolph'),(2,8))
THROUGH_SILLAGE=THROUGH_PRISME | SILLAGE_PROFILES
RESSAC_PROFILES=dict.fromkeys(('roster50__ames_mgs2','roster50__johnson_mgs2'),(2,8))
THROUGH_RESSAC=THROUGH_SILLAGE | RESSAC_PROFILES
BALISE_PROFILES=dict.fromkeys(('core__shotmaker','core__machinegun_kid','core__firetrooper','core__dirtyduck'),(2,8))
THROUGH_BALISE=THROUGH_RESSAC | BALISE_PROFILES
VIGIE_PROFILES=dict.fromkeys((
    'core__snake_mg1','core__runner_mg2','core__redblaster_mg2','core__jungle_evil',
    'archive__snake_acid_mobile','core__clown','archive__lucy_acid2','roster51__mantis_tts'),(2,8))
THROUGH_VIGIE=THROUGH_BALISE | VIGIE_PROFILES
PHARE_PROFILES=dict.fromkeys((
    'archive__chico_pw','pass19__dwarf_gekko_humanoid_mgr','archive__eli','core__owl',
    'oc__parallaxe','npc53__paz_gz','npc53__paz_phantom_tpp','roster51__galvez_pw',
    'core__skull_armor','roster50__sunny_mgr','archive__tretij'),(2,8))
THROUGH_PHARE=THROUGH_VIGIE | PHARE_PROFILES
ESSOR_SURVIVE=dict.fromkeys((
    'completion44__armored_wanderer_44','pass19__big_mouth_survive','pass19__crawler_survive',
    'pass19__frostbite_survive','pass19__mortar_survive','pass19__tracker_survive',
    'pass19__wanderer_survive','completion44__wanderer_bomber_44'),(1,6))
SCOUT='completion44__diamond_dogs_scout_44'
ESSOR_PROFILES=ESSOR_SURVIVE | {SCOUT:(3,13)}
ESSOR_EXTRAS={(SCOUT,'official--tactical-vest')}
THROUGH_ESSOR=THROUGH_PHARE | ESSOR_PROFILES
ENVOL_PROFILES=dict.fromkeys((
    'core__ninja_mg2','core__crying_wolf','archive__elisa','npc53__elsie_frances_acid',
    'archive__gustava_heffner','roster51__pliskin_mgs2','archive__ishmael','archive__laughing_beauty',
    'core__laughing_octopus','archive__man_on_fire','roster50__otacon_mgs1','archive__raging_beauty',
    'archive__screaming_beauty','npc53__tatyana_mgs3','core__raven'),(2,9))
ENVOL_EXTRAS={(uid,'oc-survive-collection') for uid in ('roster50__otacon_mgs1','core__raven')}
THROUGH_ENVOL=THROUGH_ESSOR | ENVOL_PROFILES
BASTION_PROFILES={'archive__captain':(7,34)}
BASTION_EXTRAS={('archive__captain','official--tgs2017-'+gender) for gender in ('female','male')}
# Both 2017 demo drawings face left. Every other single view starts on the right.
INSIGNE_LEFT={('archive__pmc_mgo2','official--white-beret'),
              ('archive__dd_mgo3','official--patrol-cap'),
              ('completion44__genome_soldier_44','official--light-radio')}
LEFT_IDLE=BASTION_EXTRAS|INSIGNE_LEFT
THROUGH_BASTION=THROUGH_ENVOL | BASTION_PROFILES
RELAIS_PROFILES=dict.fromkeys(('completion44__gurlukovich_merc_44','archive__raiden_vr',
                               'completion44__saintlogic_guard_44','core__snake_mg2'),(2,10))
RELAIS_EXTRAS={('core__snake_mg2','official--oxygen-cylinder'),
               ('completion44__saintlogic_guard_44','official--shield-guard')}
THROUGH_RELAIS=THROUGH_BASTION | RELAIS_PROFILES
BINOME_PROFILES=dict.fromkeys(('archive__ddog','archive__snake_tts'),(2,11))
BINOME_EXTRAS={('archive__snake_tts','official--smoking')}
THROUGH_BINOME=THROUGH_RELAIS | BINOME_PROFILES
ESCALE_PROFILES=dict.fromkeys((
    'archive__chris_survive','archive__dan_survive',
    'archive__miranda_survive','archive__nicholas_survive',
    'archive__goodluck','npc53__enrique_survive',
    'npc53__joseph_gruen_survive','npc53__chloe_dubois_survive'),(1,7))
THROUGH_ESCALE=THROUGH_BINOME | ESCALE_PROFILES
ESSAIM_PROFILES=dict.fromkeys((
    'pass19__gekko_mgr','pass19__gekko_missile_mgs4',
    'pass19__gekko_suicide_mgs4','pass19__dwarf_gekko_trenchcoat_mgs4',
    'completion__mk3_mgs4','pass19__mastiff_mgr',
    'pass19__raptor_mgr','pass19__fenrir_mgr',
    'pass19__hammerhead_mgr','pass19__slider_mgr',
    'core__khamsin','npc53__arthropod_pod_pw',
    'npc53__avian_pod_pw','npc53__mammal_pod_pw',
    'npc53__reptile_pod_pw','npc53__al_ai_mgs4',
    'npc53__gw_ai_mgs4','npc53__jd_ai_mgs4',
    'npc53__tj_ai_mgs4','npc53__tr_ai_mgs4',
    'pass40__raiden_r00'),(1,7))
THROUGH_ESSAIM=THROUGH_ESCALE | ESSAIM_PROFILES
# Armature completes Old Snake. The other Metal Gear variants advance partial wardrobes.
ARMATURE_PROFILES={'core__old_snake':(48,49)}
THROUGH_ARMATURE=THROUGH_ESSAIM | ARMATURE_PROFILES
RETRO_PROFILES={'archive__virgil_at9':(8,9)}
THROUGH_RETRO=THROUGH_ARMATURE | RETRO_PROFILES
DITE_PROFILES={
    'archive__arcade_operator':(6, 8),
    'archive__carter_survive':(6, 8),
    'archive__chaigidiel':(6, 8),
    'archive__dd_mgo3':(8, 10),
    'archive__decoy':(6, 8),
    'archive__dhorse':(10, 12),
    'archive__dwalker':(8, 9),
    'archive__fox_plus':(6, 8),
    'archive__genome_mgo1':(6, 8),
    'archive__gray_fox_mg1':(6, 8),
    'archive__harab':(6, 8),
    'archive__jennifer_sr':(6, 8),
    'archive__koppelthorn':(6, 8),
    'archive__naked_delta':(74, 76),
    'archive__old_snake_touch':(6, 8),
    'archive__pmc_mgo2':(7, 9),
    'archive__reeve':(7, 8),
    'archive__sergei_gurlukovich':(6, 8),
    'archive__skowronski_mpo':(6, 8),
    'archive__snake_mobile':(6, 8),
    'archive__snake_nes':(7, 9),
    'archive__snake_vr':(6, 8),
    'archive__social_agent':(6, 8),
    'archive__venus_acid2_mobile':(6, 8),
    'archive__vince':(6, 8),
    'archive__walker_gear':(8, 9),
    'archive__weasel_gb':(6, 8),
    'archive__xof_hospital_1984':(6, 8),
    'completion44__black_chamber_soldier_44':(6, 8),
    'completion44__fox_trooper_mpo_44':(6, 8),
    'completion44__genome_soldier_44':(9, 11),
    'completion44__msf_soldier_44':(25, 27),
    'completion44__ocelot_unit_soldier_44':(6, 8),
    'completion44__parasite_camo_44':(6, 8),
    'completion44__praying_mantis_pmc_44':(6, 8),
    'completion44__raven_sword_pmc_44':(6, 8),
    'completion44__tengu_soldier_44':(6, 8),
    'completion44__werewolf_pmc_44':(6, 8),
    'completion44__zanzibar_mercenary_44':(6, 8),
    'completion__augustine_eguabon':(6, 8),
    'completion__big_boss_epilogue':(6, 8),
    'completion__dalton_acid2':(6, 8),
    'completion__eva_mpo':(6, 8),
    'completion__flemming_acid':(6, 8),
    'completion__gekko_mgs4':(7, 8),
    'completion__little_gray_mgs4':(6, 8),
    'completion__ocelot_mpo':(7, 9),
    'completion__raikov_mpo':(6, 8),
    'completion__ronald_lensen':(6, 8),
    'completion__sophie_ndram':(6, 8),
    'core__bigboss_mg1':(6, 8),
    'core__bigboss_mg2':(6, 8),
    'core__bigboss_sr':(7, 8),
    'core__blade_wolf':(7, 9),
    'core__fatman':(6, 8),
    'core__john_sr':(6, 8),
    'core__jonathan_mgs4':(6, 8),
    'core__jonathan_mpo':(6, 8),
    'core__nick_sr':(6, 8),
    'core__night_fright':(6, 8),
    'core__skull_mist':(6, 8),
    'core__skull_sniper':(6, 8),
    'core__snake_acid2':(10, 12),
    'core__snake_gz':(6, 8),
    'core__snake_pw':(41, 43),
    'core__snake_sr':(6, 8),
    'npc53__adam_mgs3':(6, 8),
    'npc53__adam_prototype_mgs4':(6, 8),
    'npc53__bb_acid2':(6, 8),
    'npc53__boss_horse_mgs3':(6, 8),
    'npc53__carlos_esmeralda_mgs1':(6, 8),
    'npc53__chico_gz':(6, 8),
    'npc53__consuela_acid2':(6, 8),
    'npc53__daniel_quinn_mgs2':(6, 8),
    'npc53__dave_copeland_acid2':(6, 8),
    'npc53__dead_cell_mystic_mgs2':(6, 8),
    'npc53__delgado_acid2':(6, 8),
    'npc53__doc_wilson_mgs2':(6, 8),
    'npc53__dr_clark_mgs1':(6, 8),
    'npc53__end_parrot_mgs3':(6, 8),
    'npc53__escobar_acid2':(6, 8),
    'npc53__glaz_gz':(6, 8),
    'npc53__hans_davis_acid':(6, 8),
    'npc53__jeff_jones_acid':(6, 8),
    'npc53__kaz_gz':(6, 8),
    'npc53__lena_arrow_acid':(6, 8),
    'npc53__lucinda_acid2':(6, 8),
    'npc53__malak_tpp':(7, 9),
    'npc53__max_wark_mgs2':(6, 8),
    'npc53__minette_acid':(6, 8),
    'npc53__morpho_gz':(6, 8),
    'npc53__mosquito_tpp':(7, 9),
    'npc53__msf_medic_gz':(6, 8),
    'npc53__old_boy_mgs2':(6, 8),
    'npc53__old_snake_mpo_plus':(6, 8),
    'npc53__palitz_gz':(6, 8),
    'npc53__paramedic_mpo':(6, 8),
    'npc53__raiden_mpo_plus':(6, 8),
    'npc53__roddy_louiz_acid2':(6, 8),
    'npc53__rodzinski_acid2':(6, 8),
    'npc53__schmeiser_acid':(6, 8),
    'npc53__shabani_tpp':(6, 8),
    'npc53__sigint_mpo':(6, 8),
    'npc53__skull_face_gz':(6, 8),
    'npc53__sokolov_mpo':(6, 8),
    'npc53__teliko_mpo':(6, 8),
    'npc53__venus_mpo':(6, 8),
    'npc53__victoria_reed_mobile':(6, 8),
    'npc53__viggo_hach_acid':(6, 8),
    'npc53__viscount_tpp':(6, 8),
    'npc53__vr_otacon_mobile':(6, 8),
    'npc53__zero_2014_mgs4':(6, 8),
    'npc53__zero_cipher_tpp':(6, 8),
    'npc53__zero_mpo':(6, 8),
    'pass19__assassin_box_pw':(6, 8),
    'pass19__bomb_box_pw':(6, 8),
    'pass19__box_tank_pw':(6, 8),
    'pass19__box_tank_smoke_pw':(6, 8),
    'pass19__box_tank_stun_pw':(6, 8),
    'pass19__love_box_pw':(6, 8),
    'pass19__rescue_box_pw':(6, 8),
    'pass19__smoke_box_pw':(6, 8),
    'pass19__stun_box_pw':(6, 8),
    'roster50__alice_acid':(6, 8),
    'roster50__anderson_mgs1':(6, 8),
    'roster50__baker_mgs1':(6, 8),
    'roster50__boris_mgr':(6, 8),
    'roster50__campbell_gb':(6, 8),
    'roster50__codetalker_mgsv':(6, 8),
    'roster50__colonel_ai_mgs2':(6, 8),
    'roster50__commander_mobile':(6, 8),
    'roster50__courtney_mgr':(6, 8),
    'roster50__diane_mg1':(6, 8),
    'roster50__ellen_mg1':(6, 8),
    'roster50__four_horsemen_mg2':(6, 8),
    'roster50__george_mgr':(7, 9),
    'roster50__harks_gb':(6, 8),
    'roster50__houseman_mgs1':(6, 8),
    'roster50__huey_mgsv':(7, 9),
    'roster50__huey_pw':(6, 8),
    'roster50__jacobsen_mg2':(6, 8),
    'roster50__jennifer_mg1':(6, 8),
    'roster50__johnny_sr_mgs3':(6, 8),
    'roster50__kasler_mg2':(6, 8),
    'roster50__kaz_mgsv':(8, 10),
    'roster50__kevin_mgr':(6, 8),
    'roster50__madnar_mg1':(6, 8),
    'roster50__marv_mg2':(6, 8),
    'roster50__mcbride_gb':(6, 8),
    'roster50__mccoy_acid':(6, 8),
    'roster50__meiling_gb':(6, 8),
    'roster50__nmani_mgr':(6, 8),
    'roster50__otacon_mobile':(6, 8),
    'roster50__schneider_mg1':(6, 8),
    'roster50__steve_mg1':(6, 8),
    'roster50__stillman_mgs2':(6, 8),
    'roster50__takiyama_acid2':(6, 8),
    'roster51__boss_delta':(7, 9),
    'roster51__decoy_tts':(6, 8),
    'roster51__dolzaev_mgr':(6, 8),
    'roster51__end_delta':(6, 8),
    'roster51__eva_delta':(7, 9),
    'roster51__fear_delta':(6, 8),
    'roster51__fury_delta':(6, 8),
    'roster51__general_gb':(6, 8),
    'roster51__ghost_mpo':(6, 8),
    'roster51__granin_delta':(6, 8),
    'roster51__grayfox_tts':(8, 9),
    'roster51__guy_savage_delta':(6, 8),
    'roster51__johnny_delta':(6, 8),
    'roster51__johnny_tts':(6, 8),
    'roster51__liquid_tts':(7, 9),
    'roster51__meryl_tts':(9, 11),
    'roster51__miller_mgs1':(6, 8),
    'roster51__ocelot_delta':(6, 8),
    'roster51__ocelot_tts':(7, 9),
    'roster51__otacon_tts':(6, 8),
    'roster51__pain_delta':(6, 8),
    'roster51__paramedic_delta':(6, 8),
    'roster51__raikov_delta':(6, 8),
    'roster51__raven_tts':(6, 8),
    'roster51__sigint_delta':(6, 8),
    'roster51__sokolov_delta':(6, 8),
    'roster51__sorrow_delta':(6, 8),
    'roster51__sorrow_mgs3':(6, 8),
    'roster51__volgin_delta':(9, 11),
    'roster51__wolf_tts':(6, 8),
    'roster51__zero_delta':(6, 8),
}
PROFILES={uid:(total,total) for uid,(_,total) in THROUGH_RETRO.items()} | DITE_PROFILES
assert len(PROFILES)==382 and len(DITE_PROFILES)==188
ESSAIM_RIGS={(uid,'original') for uid in ESSAIM_PROFILES if uid not in (
    'pass19__mastiff_mgr','pass19__raptor_mgr','pass19__slider_mgr','pass40__raiden_r00')}
COMPLETE_RIGS=FLUX_RIGS|ESSAIM_RIGS|{
    ('archive__walker_gear','original'),('archive__dwalker','original'),('completion__gekko_mgs4','original'),
    ('archive__virgil_at9','original'),('pass19__dwarf_gekko_humanoid_mgr','original')}
TRACKS=('walk','guard','crouch','attack','hit','ko')


def reference(filename,expected,profiles,views):
    raw=(HERE/filename).read_bytes()
    assert sha256(raw).hexdigest()==expected
    rows=csv.reader(raw.decode().splitlines())
    assert next(rows)==['UID','Tenue','Sens','Fichier','SHA-256','x','y','Largeur','Hauteur']
    result=defaultdict(list)
    for uid,skin,side,file,digest,*rect in rows:
        pair=result[uid,skin]
        if (uid,skin) in LEFT_IDLE:
            assert side=='G' and not pair
        else:
            assert side==('D' if not pair else 'G') and len(pair)<2
        pair.append([file,digest,list(map(int,rect))])
    assert sum(map(len,result.values()))==views
    if filename=='repos-7264f42a.csv':
        assert len(result)==202 and len({uid for uid,_ in result})==29
        assert all(k[1].startswith(('official--','pw-','mgs4-')) for k in result)
        assert sorted(uid for (uid,_),v in result.items() if len(v)==2)==['core__old_snake']*4+['core__snake_pw']*17
        return dict(result)
    if filename=='repos-3a2e1aca.csv':
        assert len(result)==len({uid for uid,_ in result})==190
        assert {k for k in result if k[1]=='oc-metalgear-atelier'}=={
            ('archive__xof_hospital_1984','oc-metalgear-atelier'),('roster51__end_delta','oc-metalgear-atelier')}
        assert {uid for (uid,skin),v in result.items() if len(v)==2}=={
            'core__snake_pw','core__skull_mist','core__skull_sniper','roster50__kaz_mgsv'}
        assert all((skin=='metalgear' if len(v)==2 else skin in ('oc-metalgear-archive','oc-metalgear-atelier'))
                   for (_,skin),v in result.items())
        return dict(result)
    if filename=='repos-78cfc137.csv':
        assert len(result)==191 and len({uid for uid,_ in result})==188
        duplicates={'archive__reeve','archive__virgil_at9','roster50__kaz_mgsv'}
        assert {uid for uid,skin in result if skin=='oc-tuxedo-collection'}==duplicates
        assert all((uid,'oc-tuxedo-archive') in result for uid in duplicates)
        assert [uid for uid,skin in result if skin=='oc-tuxedo-atelier']==['archive__xof_hospital_1984']
        assert {uid for (uid,skin),v in result.items() if len(v)==2}=={'core__skull_mist','core__skull_sniper'}
        assert all((skin=='tuxedo' if len(v)==2 else skin in ('oc-tuxedo-archive','oc-tuxedo-atelier','oc-tuxedo-collection'))
                   for (_,skin),v in result.items())
        return dict(result)
    if filename=='repos-ca3fd0f6.csv':
        assert len(result)==len({uid for uid,_ in result})==189
        assert [uid for uid,skin in result if skin=='oc-furry-atelier']==['archive__xof_hospital_1984']
        assert {uid for (uid,skin),v in result.items() if len(v)==2}=={
            'core__skull_mist','core__skull_sniper','roster50__kaz_mgsv'}
        assert all((skin=='furry' if len(v)==2 else skin in ('oc-furry-archive','oc-furry-atelier'))
                   for (_,skin),v in result.items())
        return dict(result)
    if filename=='repos-d51b1202.csv':
        assert len(result)==len({uid for uid,_ in result})==187
        assert [uid for uid,skin in result if skin=='oc-retro-atelier']==['archive__xof_hospital_1984']
        assert {uid for (uid,skin),v in result.items() if len(v)==2}=={
            'core__skull_mist'}
        assert all((skin=='retro' if len(v)==2 else skin in ('oc-retro-archive','oc-retro-atelier'))
                   for (_,skin),v in result.items())
        return dict(result)
    if filename=='repos-5d1cca12.csv':
        assert len(result)==370 and {uid for uid,_ in result}==DITE_PROFILES.keys()
        assert sum(len(v)==2 for v in result.values())==11
        for uid,(before,total) in DITE_PROFILES.items():
            assert sum(k[0]==uid for k in result)==total-before
        return dict(result)
    if profiles is None:
        assert len(result)==len({uid for uid,_ in result})==190
        assert {k for k in result if k[1]=='oc-zombie-atelier'}=={('archive__xof_hospital_1984','oc-zombie-atelier')}
        assert {uid for (uid,skin),v in result.items() if len(v)==2}=={
            'core__snake_pw','core__skull_mist','core__skull_sniper','roster50__kaz_mgsv'}
        assert all((skin=='zombie' if len(v)==2 else skin in ('zombie-archive','oc-zombie-atelier'))
                   for (_,skin),v in result.items())
        return dict(result)
    assert {uid for uid,_ in result}==profiles.keys()
    for uid,(before,total) in profiles.items():
        assert sum(k[0]==uid for k in result)==total-before
    return dict(result)


HISTORY=reference('repos-de58a90d.csv','b9c1d58d9c6ca7f7b05c4efed9730b686f2a0c213792883a17c4902c1a358e04',FIRST,16)
SECOND=reference('repos-d9a49547.csv','088b6ae75fe9e0e6f3ae5db6668cbf84ae8957fc6b41d6fe3319ab2eb3a35a8f',ASCENDED,51)
CURRENT=reference('repos-738f070a.csv','92f9fee29c4792d80e023f3399bc3917ed7d6e48c9e6ded88bccbe62e888b955',NEW,36)
BATCH=reference('repos-2c1d2022.csv','d092db097f636a44e1448664340868b214b4c4bf8c27c7121053b152a5a1caf3',LATEST,69)
ELAN_RESTS=reference('repos-c4f24c4b.csv','19623d7e682a94780fa27adc773e902e5f4281c6846248e64e0a1292f0a1603c',ELAN_PROFILES,82)
CAP_RESTS=reference('repos-c4d54c62.csv','50dbefd03417526c5f9992b446799fb6c15d519ec3a6305a476e497fa67f1f71',CAP_PROFILES,46)
RIVE_RESTS=reference('repos-9dd7e9b8.csv','6ed7af11c064d0235df0b6e2ad66a78c38b9b29dc7916b24173e61efa3c22f80',RIVE_PROFILES,30)
ARC_RESTS=reference('repos-2794e5f0.csv','bc5f1c57cf8c488d37085ee781529a04d4943e385aa5f85588a73ea11ff6eed3',ARC_PROFILES,32)
DELTA_RESTS=reference('repos-18fea19f.csv','407423c361b5f2a799a4b7777394228a5f49c68cf1b2b7a76a03f23ccb57da41',DELTA_PROFILES,85)
ONDE_RESTS=reference('repos-e21c711c.csv','cbc1bdccadc3fdc0295941140213550da9b89ab6156a267d81709968a561085c',ONDE_PROFILES,138)
FLUX_RESTS=reference('repos-5f578e69.csv','4ab67211d06ac3684fa7d81905df83b5967491de0667ff5002876c49055ba421',FLUX_PROFILES,20)
PRISME_RESTS=reference('repos-4f15d2ed.csv','3c50257fc715e3784f9e5d2fffcc155c02923fd83295b6519f29b73b681427a9',PRISME_PROFILES,120)
SILLAGE_RESTS=reference('repos-2d58224f.csv','df2667750da403c647c0a4b603f5171570ad9e255b3dff943d48da9c889b25c7',SILLAGE_PROFILES,12)
RESSAC_RESTS=reference('repos-cecf5f78.csv','c5f7ce29570f08b2fb4b44a370f299d7e9ea44abf4915cf38992e7267de408c8',RESSAC_PROFILES,12)
BALISE_RESTS=reference('repos-7becf4ad.csv','d92c53e2678af7317a98cb26b8710f70f855ee6be7ecb7e56121779d805a7394',BALISE_PROFILES,24)
VIGIE_RESTS=reference('repos-335809b0.csv','a1f54c596ec12f1314ea7b9cd3a52ba7c8002202b47bfa8fffb38034b127d1d7',VIGIE_PROFILES,48)
PHARE_RESTS=reference('repos-67e7df92.csv','f2f404c19b89d501c7b81c8d4cc4b1c30f9dbd29266bda6643a1640f4a88dab0',PHARE_PROFILES,79)
ESSOR_RESTS=reference('repos-6913eaea.csv','c9c3ab8968186118a9b7874c63bc52af24167a2ed3040e713c00c8d112b32176',ESSOR_PROFILES,50)
ENVOL_RESTS=reference('repos-e89aadf2.csv','c7c38bb3e31764a3ac46c8abcc84eddfd9f9966b9c70049f226f2a6112bba797',ENVOL_PROFILES,125)
BASTION_RESTS=reference('repos-0493bc77.csv','d06176ac112547999ed3e5753e3d2d68a556698c93916bf9490d6dd320fce5ba',BASTION_PROFILES,27)
RELAIS_RESTS=reference('repos-2b65bb75.csv','5b8d11ef555fc76933199a42d3b56b1fc70529d0da6aaaef7ba2b45dbbe54ed6',RELAIS_PROFILES,32)
BINOME_RESTS=reference('repos-8dda7013.csv','9c24ee08aa91e982d47e0b0e7ec7c5eb946ef38b149edee0a78efe2c21410699',BINOME_PROFILES,18)
ESCALE_RESTS=reference('repos-1f9f4465.csv','0b92c450ab41e794dca52103519ef8f8ef89c74457e722c8df5d9ae1553d3f3a',ESCALE_PROFILES,48)
ESSAIM_RESTS=reference('repos-00674e5d.csv','152fa2f0022b5ca39c142bef3ee9b81a870b5f5489002a662e5d099cb27cf1a8',ESSAIM_PROFILES,129)
HORDE_RESTS=reference('repos-219211f4.csv','3c3f03d4ee74c721e96393541839ac6d6238c395dce80421d6a1d69b231f5060',None,194)
INSIGNE_RESTS=reference('repos-7264f42a.csv','dccdd39b6c258be0735b6a8478f551a3b71d67327efedd0ec6e16073d17f327b',None,223)
ARMATURE_RESTS=reference('repos-3a2e1aca.csv','1f1149e2a6c37541f0c1b2aa28b902cdaea44ef4051e96770035210a1af5a134',None,194)
SOIREE_RESTS=reference('repos-78cfc137.csv','31b19950150436aa7187b6101a843cfef3b36dd33fb1444929d3d5b07767754b',None,193)
FURRY_RESTS=reference('repos-ca3fd0f6.csv','583839f324b5de6b32adaf77483de707f2bd82163a13f5507bb27f5d936ffcc6',None,192)
RETRO_RESTS=reference('repos-d51b1202.csv','413e01190646749ce5cf0f92dc8928bf0aa740cc68e5696d60517dc9e0d924af',None,188)
DITE_RESTS=reference('repos-5d1cca12.csv','fe6fd2b6ddae9a19336823aac96aea507641170d86b8a3adf74bc23532ab6b3b',None,381)
DITE_EXTRAS={
    ('archive__carter_survive', 'oc-survive-collection'),
    ('archive__xof_hospital_1984', 'oc-cyborg-atelier'),
    ('archive__xof_hospital_1984', 'oc-survive-atelier'),
    ('core__blade_wolf', 'oc-survive-collection'),
}
RETRO_EXTRAS={k for k in RETRO_RESTS if k[1]=='oc-retro-atelier'}
FURRY_EXTRAS={k for k in FURRY_RESTS if k[1]=='oc-furry-atelier'}
SOIREE_EXTRAS={k for k in SOIREE_RESTS if k[1] in ('oc-tuxedo-collection','oc-tuxedo-atelier')}
ARMATURE_EXTRAS={('archive__xof_hospital_1984','oc-metalgear-atelier')}
INSIGNE_EXTRAS={
    ('archive__dd_mgo3', 'official--patrol-cap'),
    ('archive__naked_delta', 'official--one-eyed-crocodile-cap'),
    ('archive__naked_delta', 'official--prisoner-bandaged'),
    ('archive__pmc_mgo2', 'official--white-beret'),
    ('archive__snake_nes', 'official--infrared-goggles'),
    ('archive__virgil_at9', 'official--deployed'),
    ('completion44__genome_soldier_44', 'official--light-radio'),
    ('completion44__msf_soldier_44', 'official--guard-versus'),
    ('completion44__msf_soldier_44', 'official--scout-versus'),
    ('completion__gekko_mgs4', 'official--original-archives'),
    ('core__old_snake', 'official--octocamo-digital-red'),
    ('core__old_snake', 'official--octocamo-laughing'),
    ('core__old_snake', 'official--octocamo-snake'),
    ('core__snake_acid2', 'official--epilogue-bandages'),
    ('roster51__volgin_delta', 'official--red-combat-suit-archives')}
HORDE_EXTRAS={('archive__xof_hospital_1984','oc-zombie-atelier')}
SERIES={'cimes':HISTORY,'ascension':SECOND,'crete':CURRENT,'front':BATCH,'elan':ELAN_RESTS,
        'cap':CAP_RESTS,'rive':RIVE_RESTS,'arc':ARC_RESTS,'delta':DELTA_RESTS,'onde':ONDE_RESTS,'flux':FLUX_RESTS,
        'prisme':PRISME_RESTS,'sillage':SILLAGE_RESTS,'ressac':RESSAC_RESTS,'balise':BALISE_RESTS,
        'vigie':VIGIE_RESTS,
        'phare':PHARE_RESTS,
        'essor':ESSOR_RESTS,
        'envol':ENVOL_RESTS,'bastion':BASTION_RESTS,'relais':RELAIS_RESTS,'binome':BINOME_RESTS,'escale':ESCALE_RESTS,'essaim':ESSAIM_RESTS,'horde':HORDE_RESTS,'insigne':INSIGNE_RESTS,'armature':ARMATURE_RESTS,'soiree':SOIREE_RESTS,'furry':FURRY_RESTS,'retro':RETRO_RESTS,'dite':DITE_RESTS}
IDLES={key:views for group in SERIES.values() for key,views in group.items()}
SERIES_FOR={key:name for name,group in SERIES.items() for key in group}
assert len(IDLES)==sum(map(len,SERIES.values()))
CIMES=set(HISTORY)
ASCENSION=set(SECOND)
CRETE=set(CURRENT)
FRONT=set(BATCH)
ELAN=set(ELAN_RESTS)
CAP=set(CAP_RESTS)
RIVE=set(RIVE_RESTS)
ARC=set(ARC_RESTS)
DELTA=set(DELTA_RESTS)
ONDE=set(ONDE_RESTS)
FLUX=set(FLUX_RESTS)
PRISME=set(PRISME_RESTS)
SILLAGE=set(SILLAGE_RESTS)
RESSAC=set(RESSAC_RESTS)
BALISE=set(BALISE_RESTS)
VIGIE=set(VIGIE_RESTS)
PHARE=set(PHARE_RESTS)
ESSOR=set(ESSOR_RESTS)
ENVOL=set(ENVOL_RESTS)
BASTION=set(BASTION_RESTS)
RELAIS=set(RELAIS_RESTS)
BINOME=set(BINOME_RESTS)
ESCALE=set(ESCALE_RESTS)
ESSAIM=set(ESSAIM_RESTS)
HORDE=set(HORDE_RESTS)
INSIGNE=set(INSIGNE_RESTS)
ARMATURE=set(ARMATURE_RESTS)
SOIREE=set(SOIREE_RESTS)
FURRY=set(FURRY_RESTS)
RETRO=set(RETRO_RESTS)
DITE=set(DITE_RESTS)
assert DITE_EXTRAS<DITE
assert len(RETRO_EXTRAS)==1
assert len(FURRY_EXTRAS)==1
assert len(SOIREE_EXTRAS)==4
assert ARMATURE_EXTRAS<ARMATURE
assert BASTION_EXTRAS<BASTION and INSIGNE_LEFT<INSIGNE_EXTRAS<INSIGNE
PHASED=ELAN|CAP|RIVE|ARC|DELTA|ONDE|FLUX|PRISME|SILLAGE|RESSAC|BALISE|VIGIE|PHARE|ESSOR|ENVOL|BASTION|RELAIS|BINOME|ESCALE|ESSAIM|HORDE|INSIGNE|ARMATURE|SOIREE|FURRY|RETRO|DITE
# Keep the exact resting masks along the edges
# when their cropped sheets are used alongside the new actions.
MASKS={
    ('core__snake_gz','oc-retro-archive'):
        [[0,0],[1,0],[1,1],[160/512,1],[160/512,338/341],[151/512,338/341],[151/512,1],[0,1]],
    ('npc53__dr_clark_mgs1','oc-retro-archive'):
        [[0,0],[1,0],[1,1],[105/152,1],[105/152,328/331],[94/152,328/331],[94/152,1],[0,1]],
    ('roster51__ocelot_tts', 'oc-metalgear-archive'):
        [[0,0],[1,0],[1,1],[302/512,1],[302/512,336/341],[261/512,336/341],[261/512,1],[0,1]],
    ('npc53__chico_gz', 'oc-metalgear-archive'):
        [[0,0],[99/311,0],[99/311,2/360],[144/311,2/360],[144/311,0],[1,0],[1,1],[0,1]],
    ('npc53__dr_clark_mgs1', 'oc-metalgear-archive'):
        [[0,0],[133/354,0],[133/354,2/336],[152/354,2/336],[152/354,0],[1,0],[1,1],[0,1]],
    ('npc53__venus_mpo', 'oc-metalgear-archive'):
        [[0,0],[1,0],[1,1],[277/512,1],[277/512,335/341],[264/512,335/341],[264/512,1],[0,1]],
    ('archive__paz','oc-survive-archive'):[
    [0,0],[1,0],[1,1],[261/512,1],[261/512,501/512],[236/512,501/512],[236/512,1],[0,1]],
    (SCOUT,'oc-metalgear-archive'):[
        [0,0],[1,0],[1,1],[258/512,1],[258/512,499/512],[211/512,499/512],[211/512,1],[0,1]],
    ('archive__gustava_heffner','oc-metalgear-archive'):[
        [0,0],[1,0],[1,1],[253/512,1],[253/512,507/512],[238/512,507/512],[238/512,1],[0,1]],
    ('archive__man_on_fire','oc-metalgear-archive'):[
        [0,0],[1,0],[1,1],[269/512,1],[269/512,502/512],[231/512,502/512],[231/512,1],[0,1]],
    ('archive__captain','oc-metalgear-archive'):[
        [0,0],[1,0],[1,1],[342/590,1],[342/590,507/512],[330/590,507/512],[330/590,1],[0,1]],
    ('core__solidus','oc-metalgear-archive'):[
        [0,0],[1,0],[1,1],[0,1],[0,394/465],[20/609,394/465],[20/609,370/465],[0,370/465]],
    ('archive__ddog','official--battle-dress'):[
        [0.025936599,0],[1,0],[1,1],[0,1],[0,0.3894081],[0.025936599,0.35046729]],
    ('archive__ddog','oc-cyborg-archive'):[
        [0,0],[1,0],[1,250/404],[477/487,250/404],[477/487,304/404],[1,304/404],[1,1],[0,1]],
    ('archive__ddog','oc-survive-archive'):[
        [0,0],[1,0],[1,1],[0,1],[0,131/404],[10/490,131/404],[10/490,100/404],[0,100/404]],
    ('archive__ddog','official--sneaking-suit-stun'):[
        [0,0],[1,0],[1,0.358695652],[0.963768116,0.389751553],[0.963768116,1],[0,1]],
    ('archive__ddog','oc-tuxedo-archive'):[
        [0,0],[1,0],[1,232/434],[478/491,232/434],[478/491,318/434],[1,318/434],[1,1],[0,1]],
    ('archive__ddog','zombie-archive'):[
        [14/491,0],[1,0],[1,1],[0,1],[0,150/428],[14/491,150/428]],
    ('archive__snake_tts','oc-survive-archive'):[
        [0,0],[1,0],[1,450/512],[500/512,450/512],[500/512,475/512],[1,475/512],[1,1],[0,1]]}
PAIRED={k for k,v in IDLES.items() if len(v)==2}
# The two deliveries started from the same 82 resting views. Keep the CSV
# in its original order while preserving the seven already numbered pairs.
RISING=tuple(('core__raiden',key) for key in (
    'mgr-custom-body-blue','mgr-custom-body-red','mgr-custom-body-desperado',
    'mgr-mariachi-uniform','official--business-suit','official--epilogue-suit'
))+(('core__sam','official--dlc-original-right-arm'),)
assert set(RISING)<=ELAN and len(PAIRED.intersection(RISING))==4
ORDER=([k for k in IDLES if k not in PHASED]+list(RISING)+[k for k in ELAN_RESTS if k not in RISING]
       +[k for k in IDLES if k in PHASED and k not in ELAN])
PAGES={k:f'assets/wardrobe-archive/releve-actions-{i:03d}.png' for i,k in enumerate(ORDER,31)}
assert len(ORDER)==len(PAGES)==len(IDLES)


def paths(key):
    right=PAGES[key]
    return [right,right[:-4]+'-left.png'] if key in RISING else [right]


def rising_sources():
    receipt=(HERE.parent/'rising/production-receipt.json').read_bytes()
    assert sha256(receipt).hexdigest()=='bcb1aa44a4c9fbd5ce1ac1bca33faf457a475461807bc875b9fabcdf46ebb513'
    sources={r['file'].removeprefix('public/cqc/'):r['sha256'] for r in json.loads(receipt)['costumes']}
    assert sources.keys()=={path for k in RISING for path in paths(k)}
    return sources


RISING_SOURCES=rising_sources()


def evidence(key,dirs,frames,manifest,durations,resources):
    row=manifest[key]
    if key in BASTION|RELAIS|BINOME|ESCALE|ESSAIM|HORDE|INSIGNE|ARMATURE|SOIREE|FURRY|RETRO|DITE:
        assert row['sourceFacing']==(-1 if key in LEFT_IDLE else 1),key
    primary,*opposite=IDLES[key]
    assert [row['source'],row['sourceSHA256'],row['sourceRect']]==primary,key
    if opposite:
        assert [row['oppositeSource'],row['oppositeSHA256'],row['oppositeSourceRect']]==opposite[0],key
    else:
        assert not any(row.get(k) for k in ('oppositeSource','oppositeSHA256','oppositeSourceRect'))
    sheets=[row['sheet']]
    if key in RISING:
        sheets.append(row['oppositeSheet'])
        assert sheets[1]['sha256']!=sheets[0]['sha256'],key
        assert all(s['sha256']==RISING_SOURCES[s['file']] for s in sheets),key
    else:
        assert not row.get('oppositeSheet'),key
    assert [s['file'] for s in sheets]==paths(key),key
    assert all(s['sha256'] in resources and set(s['cells'])==set(TRACKS) for s in sheets)
    # In three Rising archives only the idle is reflected. Both sets of
    # gestures must still match their own files and rectangles exactly.
    for side,face in enumerate(dirs):
        source=opposite[0] if side and opposite else primary
        sheet=sheets[side] if key in RISING else sheets[0]
        assert face['sampled']==durations and face['eligible'],key
        idle,=face['actions']['idle']
        assert frames[idle][:3]==source and source[1] in resources,(key,side)
        if key in PHASED:
            assert frames[idle][3]==MASKS.get(key),(key,side)
        for track in TRACKS:
            idx,=face['actions'][track]
            cell=sheet['cells'][track]
            expected=[cell[s] for s in ('x','y','w','h')]
            assert frames[idx][:3]==[sheet['file'],sheet['sha256'],expected],(key,side,track)
    return ['\n'.join(r[i] for r in IDLES[key]) for i in (0,1)]+[
        '\n'.join(s[k] for s in sheets) for k in ('file','sha256')]+[
        '\n'.join(' · '.join(map(str,r[2])) for r in IDLES[key])]


def add(table,options,events,assemblies):
    parts={tuple(r[-2:]):r for r in assemblies}
    groups=defaultdict(list)
    for o in options:
        groups[o['uid']].append(o)
    assert {u for u,g in groups.items() if all(o['moving'] for o in g)}==PROFILES.keys()
    assert {u for u,g in groups.items() if all(o['was'] for o in g)}==THROUGH_RETRO.keys()
    rows=[]
    for uid,(before,total) in PROFILES.items():
        items=groups[uid]
        assert len(items)==total and sum(o['was'] for o in items)==before
        for o in items:
            assert o['was'] == (o['key'] not in DITE)
            if o['key'] in COMPLETE_RIGS:
                assert not o['body'] and o['articulated'] and not o['total']
                assert parts[o['key']][3:6]==['Non','Oui',len(events)]
                summary=['—','—','—','Pièces']
                counts=parts[o['key']][6:6+len(events)]
            else:
                assert o['body'] and o['coverage']==6 and o['used']==10
                summary=[o['total'],o['coverage'],o['used'],o['groups']]
                counts=[min(o['counts'][e]) for e in events]
            rows.append([o['name'],o['ep'],o['label'],o['family'],'Déjà animée' if o['was'] else 'Nouveaux gestes',
                         *summary,*counts,o['uid'],o['id']])
    table('Profils complets','Depuis 5d1cca12. Gestes du corps en dessins distincts, repos compris, minimum des deux sens. Pièces en images avec consigne sur la durée. Le nom renvoie au profil.',
          ['Personnage','Épisode','Tenue','Famille','Évolution','Dessins','États sur 6','Commandes sur 10','Jeux de poses',
           *events.values(),'UID','Identifiant de tenue'],
          [34,27,43,24,23,13,15,16,16]+[20]*len(events)+[50,48],rows)


def verify(tables):
    rows=tables['Profils complets'][3]
    family={tuple(r[-2:]):r for r in rows}
    all_rows={tuple(r[-2:]):r for r in tables['Tenues'][3]}
    rituals={tuple(r[-2:]):r for r in tables['Rituels'][3]}
    assert len(rows)==len(family)==sum(total for _,total in PROFILES.values())==3440
    assert family.keys()=={k for k in all_rows if k[0] in PROFILES}
    assert {k for k,r in family.items() if r[4]=='Nouveaux gestes'}==DITE
    complete={r[-1]:r for r in tables['Par profil'][3] if r[7]==0}
    assert complete.keys()==PROFILES.keys()
    for uid,(old,total) in PROFILES.items():
        assert complete[uid][2:8]==[old,total-old,total,total,1.0,0]
    pieces={tuple(r[-2:]):r for r in tables['Pièces'][3]}
    assert {k for k,r in family.items() if r[8]=='Pièces'}==COMPLETE_RIGS
    for k,r in family.items():
        entry=all_rows[k]
        if k in COMPLETE_RIGS:
            assert entry[3]=='Pièces' and k not in rituals and r[5:8]==['—']*3
            assert pieces[k][3:6]==['Non','Oui',10] and r[9:19]==pieces[k][6:16]
            continue
        assert r[5:9]==[entry[i] for i in (5,8,9,10)]
        for text,count in zip(rituals[k][4:14],r[9:19],strict=True):
            assert count==min(int(part.rsplit(' · ',1)[1]) for part in text.split(' / '))>=2
