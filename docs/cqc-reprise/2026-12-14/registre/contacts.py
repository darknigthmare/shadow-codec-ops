"""Protect active drawings and durations on the 703 native Versus sheets."""
from hashlib import sha256
import json

# At bf053264 these directions alone had >=3 cells in a pair whose minimum
# was lower. The other side may grow, while this one's whole sequence is pinned.
COMPLETE_SIDE={
    ('core__chris_jenner',skin,0):{'special','super'} for skin in ('nextgen','original')
}
COMPLETE_SIDE.update({
    ('core__kaz_pw','tuxedo',1):{'heavy','light','specialForward'},
    ('npc53__paz_gz','tuxedo',1):{'specialDown'},
    ('roster50__naomi_mgs1','tuxedo',0):{'throw'},
    ('roster51__grayfox_tts','original',1):{'heavy','light','special','specialDown','specialForward','super'},
})

# Reference from the bf053264 renderer, with one intentional correction.
# For these six utilities only, use the original first preparation drawing
# for the one active tick that previously showed idle, on both sides.
REALIGNED={
    ('core__ocelot_mgs1','metalgear'),('core__solid','metalgear'),
    ('pass19__dwarf_gekko_humanoid_mgr','trenchcoat'),('pass19__mastiff_mgr','original'),
    ('pass19__slider_mgr','original'),('roster51__mantis_tts','cyborg')
}
EXPECTED='f68529840a5a4c298556457fd8dcbac743497d64a860dcc8fb999887f7b67214'


def measure(key,dirs,before,moves):
    """Use sheet-local cell numbers, independent of deferred batch order."""
    assert len(dirs)==2 and all(dirs),key
    for side,face in enumerate(dirs):
        cells=dict.fromkeys(i for group in face['actions'].values() for i in group)
        local={cell:i for i,cell in enumerate(cells)}
        phases=face['phases']
        assert phases.keys()==moves.keys(),key
        for slot,minimum in zip(moves,before,strict=True):
            runs=phases[slot]
            order=('startup','active','recovery')
            sequence=[[(local[cell],ticks) for cell,ticks in runs[p]] for p in order]
            durations=[sum(n for _,n in phase) for phase in sequence]
            shown={cell for phase in runs.values() for cell,ticks in phase}
            assert shown==set(face['moves'][slot]),(key,slot)
            assert all(ticks>0 for part in sequence for _,ticks in part)
            if slot=='utility' and key in REALIGNED:
                assert durations[1]==1 and runs['active'][0][0] not in face['actions']['idle'],key
            keep=minimum>=3 or slot in COMPLETE_SIDE.get((*key,side),())
            yield [*key,side,slot,durations,sequence if keep else sequence[1]]


def verify(rows):
    assert len(rows)==len({tuple(r[:4]) for r in rows})==14060
    assert sum(sum(row[4]) for row in rows)==694452
    actual=sha256(json.dumps(sorted(rows),separators=(',',':')).encode()).hexdigest()
    assert actual==EXPECTED,('Durée ou dessin protégé modifié',actual)
    print('14 060 séquences natives, 694 452 images, 5 949 séquences intégrales conservées et 12 effets recalés.')
