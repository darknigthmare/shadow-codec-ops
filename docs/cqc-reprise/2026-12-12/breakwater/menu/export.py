"""Portable fitting room. Only sprite paths registered by the game are included."""
from pathlib import Path
import argparse, json, hashlib, zipfile, re, sys
here=Path(__file__).resolve().parent
game=here.parents[4]/'public/cqc'
base=game/'originals/veilbreak'
read=lambda f: (base/f).read_text()
catalog=json.loads((game/'data/veilbreak-content.json').read_text())
defense='--defense' in sys.argv or globals().get('DEFENSE_ONLY',False)
low='--low' in sys.argv or globals().get('LOW_ONLY',False)
if defense and low:
    raise ValueError('Choose a single collection')
if low:
    scripts=['battle-poses','battle-low','battle-ground']
    tabs=('low','specialDown')
elif defense:
    scripts=['battle-poses','battle-defense','battle-ground']
    tabs=('defense',)
else:
    scripts=['battle-outfit-poses','battle-poses','battle-walk','battle-ground']
    tabs=('walk','light')
code='\n'.join(read(f+'.js') for f in scripts)
room=read('motion-room.js').replace('export function bindMotionRoom','function bindMotionRoom')
room=room.replace("mode='walk'", "mode='"+tabs[0]+"'")
section=re.search(r'<dialog id="motionRoom".*?</dialog>',read('index.html'),re.S)[0]
section=re.sub(r'<button data-motion="([a-zA-Z]+)"[^>]*>.*?</button>',
               lambda m: m[0] if m[1] in tabs else '', section)
section=section.replace('class="mr-tabs"', 'class="mr-tabs" style="grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:1fr"')
agents=[]
for f in catalog['fighters']:
    moves={}
    for slot in tabs:
        if slot not in f['combat']['moves']:
            continue
        moves[slot]={k:f['combat']['moves'][slot][k] for k in ('startup','active','recovery')}
    agents.append(dict(id=f['id'],speed=f['speed'],name=f['name'],combat=dict(moves=moves),
        costumes=[{k:c[k] for k in ('id','name','sprite')} for c in f['costumes']]))
stages=[dict(name=s['name'],backgroundAsset=s['backgroundAsset']) for s in catalog['stages']]
images=set(re.findall(r"""['"](originals/veilbreak/assets/(?:outfit-poses|poses|walk)/[^'"]+\.png)['"]""",code))
if defense:
    images={f"originals/veilbreak/assets/defense/{c['id']}.png" for f in agents for c in f['costumes']}
if low:
    images={f"originals/veilbreak/assets/low/{c['id']}_{slot}.png" for f in agents for c in f['costumes']
            for slot in tabs if slot=='low' or f['id']=='vb_switchback'}
images.update(s['backgroundAsset'] for s in stages)
payload=json.dumps(dict(agents=agents,stages=stages),ensure_ascii=False).replace('<','\\u003c')
section=section.replace('<div><p class="eyebrow">Salon d’essayage</p><h2 id="motionAgent"></h2></div>', '''<div><h2 id="motionAgent" hidden></h2><select aria-label="Agent" id="agent"></select></div>''')
section=section.replace('<button id="motionApply" class="primary">Équiper la tenue <span>→</span></button>',
 '<button hidden id="motionApply"></button><select id="place" aria-label="Décor"></select>')
html="""<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>VEILBREAK · Salon d’essayage</title>
<style>"""+read('veilbreak.css')+read('motion-room.css')+"""
html,body{background:#071311}#motionRoom::backdrop{background:radial-gradient(ellipse at 38% 30%,#23413e,#061113)}
#motionRoom :is(#motionClose,#motionApply){display:none}
#motionRoom #agent,#motionRoom #place{width:100%;border:1px solid #e8bc78;background:#e8bc78;color:#15201f;letter-spacing:.015em}
#motionRoom #agent {font-size:clamp(16px,2.1vw,25px);padding-block:3px}
#motionRoom #place{background:#0b1919;color:#e8bc78}
@media (max-width:539px) and (max-height:640px){.mr-view{height:clamp(118px,100dvh - 386px,258px)}}
</style></head>
<body><button id="motionOpen" hidden></button>"""+section+'<script>\n'+code+'\n'+room+"""
const {agents,stages}="""+payload+""";
const get=id=>document.getElementById(id);
const actors=get('agent'),places=get('place'),preview=get('motionRoom');
const select=(input,items)=>input.replaceChildren(...items.map((item,k)=>new Option(item.name,k)));
select(actors,agents);select(places,stages);
let costume=0;
bindMotionRoom({asset:p=>p,view(){
 const agent=agents[actors.selectedIndex];
 return {agent,look:agent.costumes[costume],stage:stages[places.selectedIndex]};
},equip(){}});
preview.oncancel=e=>e.preventDefault();
actors.onchange=()=>{
 costume=get('motionLook').selectedIndex;
 preview.close();get('motionOpen').click();actors.focus();
};
places.onchange=()=>{
 const stage=stages[places.selectedIndex];
 get('motionScene').style.backgroundImage='url("'+stage.backgroundAsset+'")';
 get('motionLocation').textContent=stage.name;
};
get('motionOpen').click();
</script></body></html>"""
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--low', action='store_true',help='Low strikes and Switchback slides')
    parser.add_argument('--defense', action='store_true',help='Only the four defensive poses of every look')
    parser.add_argument('destination',type=Path)
    target=parser.parse_args().destination
    if target.suffix=='.html':
        target.write_text(html)
    else:
        assert target.suffix=='.zip'
        assert len(images)==(108 if low else 100 if defense else 190),len(images)
        checks=[]
        with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_STORED) as out:
            out.writestr('index.html',html)
            for name in sorted(images):
                buf=(game/name).read_bytes()
                out.writestr(name,buf)
                checks.append(hashlib.sha256(buf).hexdigest()+'  '+name)
            out.writestr('SHA256.txt','\n'.join(checks)+'\n')
            out.writestr('Lire.txt','Extraire le dossier complet puis ouvrir index.html dans un navigateur récent. Garder originals à côté de la page. Choisir un agent, sa tenue et un décor. Utiliser les flèches gauche et droite pour revoir chaque pose. Ce salon est silencieux et ne modifie aucune sauvegarde.\n')
        with zipfile.ZipFile(target) as src:
            assert src.testzip() is None
            for line in src.read('SHA256.txt').decode().splitlines():
                sha,path=line.split('  ')
                assert hashlib.sha256(src.read(path)).hexdigest()==sha
    print(len(images),target.stat().st_size)
