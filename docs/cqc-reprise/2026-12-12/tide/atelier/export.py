"""Export the local review tool and the native sprites used in it."""
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED
import argparse, json, hashlib, re

folder=Path(__file__).resolve().parent
game=folder.parents[4]/'public/cqc'
base=game/'originals/veilbreak'
read=lambda f: json.loads(f.read_bytes())
catalog=read(game/'data/veilbreak-content.json')
photos=set()
def pick(path):
    assert (game/path).is_file()
    photos.add(path)
    return path

actors=[]
for a in catalog['fighters']:
    moves=a['combat']['moves']['light']
    skins=[]
    for i,c in enumerate(a['costumes']):
        sheet='poses/'+a['id'] if not i else 'outfit-poses/'+c['id']
        path=pick('originals/veilbreak/assets/'+sheet+'.png')
        skins.append(dict(name=c['name'],sprite=c['sprite'],pivot=c['pivot'],bounds=c['bounds'],path=path))
    actors.append(dict(id=a['id'],name=a['name'],label=a['realName'],skins=skins,
        timing=[moves[k] for k in ('startup','active','recovery')]))
reviews=folder.parents[1]
parts=read(reviews/'tide/small/contact.json')
for kind in ['industrial','transit']:
    for item in read(reviews/'encore'/kind/'probe.json')['images']:
        parts[item['id']]=item
alpha=read(reviews/'scale/qa/alpha-bounds.json')
rigs=[]
for a in catalog['bosses']+catalog['enemies']:
    if a['visual']['kind']!='machine':continue
    uid=a['id']
    giant=uid not in parts
    if not giant:pick(a['sprite'])
    rigs.append(dict(id=uid,name=a['name'],sprite=a['sprite'],meters=a['loreHeightMeters'],
        giant=giant,bounds=alpha[uid] if giant else parts[uid]['bounds']))
rigs.sort(key=lambda r:not r['giant'])
stages=[dict(name=s['name'],path=pick(s['backgroundAsset'])) for s in catalog['stages'][:3]]
scripts=['battle-audio','battle-space','rig-joints','goliath-rig','custodian-rig','stilt-rig',
    'small-machines','industrial-machines','transit-machines','battle-machines','rig-panels','battle-outfit-poses','battle-poses']
code='\n'.join((base/(s+'.js')).read_text() for s in scripts)
for path in re.findall(r"['\"](originals/veilbreak/assets/rigs/[^'\"]*.png)['\"]",code):pick(path)
assert len(actors)==10 and len(rigs)==19 and len(photos)==127,len(photos)
payload=json.dumps(dict(actors=actors,rigs=rigs,stages=stages),ensure_ascii=False).replace('<','\\u003c')
page=(folder/'index.template.html').read_text().replace('/*RUNTIME*/',code).replace('/*DATA*/',payload)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('destination',type=Path)
    args=parser.parse_args()
    output=args.destination
    if output.suffix=='.html':
        output.write_text(page)
    else:
        assert output.suffix=='.zip'
        with ZipFile(output,'w',compression=ZIP_STORED) as out:
            out.writestr('index.html',page)
            files=[]
            for path in sorted(photos):
                raw=(game/path).read_bytes()
                out.writestr(path,raw)
                files.append(hashlib.sha256(raw).hexdigest()+'  '+path)
            out.writestr('SHA256.txt','\n'.join(files)+'\n')
            out.writestr('Lire.txt','Extraire le dossier complet, puis ouvrir index.html dans un navigateur récent. Garder le dossier originals à côté de la page. Cet atelier de visualisation est autonome et ne modifie aucune sauvegarde.\n')
        with ZipFile(output) as out:
            assert out.testzip() is None
            assert len(out.namelist())==130
    print(len(photos),output.stat().st_size)
