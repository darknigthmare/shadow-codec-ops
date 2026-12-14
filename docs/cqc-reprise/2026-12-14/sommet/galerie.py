"""Bundle the original PNGs and an offline viewer without duplicating artwork."""
from hashlib import sha256
import json
from pathlib import Path
import sys
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED

here = Path(__file__).resolve().parent
root = here.parents[3] / 'public/cqc'
script = (root / 'src/cqc-releve-actions.js').read_text(encoding='utf-8')
report = Path(sys.argv[1]).read_text(encoding='utf-8')
if '"reference":"738f070a"' in report:
    edition, start = 'crete', 74
    names = ['Raiden'] * 5 + ['Olga'] * 4 + ['Psycho Mantis'] * 4 + [
        'Revolver Ocelot'] * 4 + ['Sniper Wolf'] * 4 + ['The Pain'] * 4
    styles = [
        'MGS2 · BDU Shell 1',
        'MGS2 · Furry',
        'MGS2 · Metal Gear',
        'MGS2 · Ninja VR, adaptation',
        'MGS2 · Ninja VR, archives',
        'Tanker · Cadavre du Tanker',
        'Tanker · Expédition Dité',
        'Tanker · Totem loup arctique',
        'Tanker · Uniforme de Big Shell',
        'MGS1 · Châssis psychique',
        'MGS1 · Dité',
        'MGS1 · Zombie',
        'MGS1 · Totem rat',
        'MGS1 · Dité',
        'MGS1 · Totem ocelot',
        'MGS1 · Sans manteau',
        'MGS1 · Zombie',
        'MGS1 · Châssis de précision',
        'MGS1 · Dité',
        'MGS1 · Décomposition',
        'MGS1 · Totem loup arctique',
        'MGS3 · Expédition Dité',
        'MGS3 · Metal Gear',
        'MGS3 · Ruche mécanisée',
        'MGS3 · Zombie',
    ]
elif '"reference":"d9a49547"' in report:
    edition, start = 'ascension', 44
    names = ['Naked Snake'] * 20 + ['Ocelot'] * 3 + ['Armstrong'] * 4 + ['Vamp'] * 3
    styles = [
        'MGS3 · Barracuda',
        'MGS3 · Châssis cybernétique',
        'MGS3 · Coiffe de crocodile',
        'MGS3 · Uniforme de cérémonie',
        'MGS3 · Zombie',
        'MGS3 · GA-KO',
        'MGS3 · Maintenance',
        'MGS3 · Tiger Stripe',
        'MGS3 · Officier avec masque de Raikov',
        'MGS3 · Officier sans masque',
        'MGS3 · Olive Drab',
        'MGS3 · Prisonnier bandé',
        'MGS3 · Scientifique',
        'MGS3 · Infiltration après blessure',
        'MGS3 · Neige',
        'MGS3 · Forêt soviétique',
        'MGS3 · Totem',
        'MGS3 · Smoking',
        'MGS3 · Metal Gear',
        'MGS3 · Équipement HALO',
        'MGS2 · Dité',
        'MGS2 · Totem',
        'MGS2 · Metal Gear',
        'Revengeance · Nanomachines',
        'Revengeance · Costume de sénateur',
        'Revengeance · Rhinocéros',
        'Revengeance · Metal Gear',
        'Châssis cybernétique',
        'Chauve-souris',
        'Metal Gear',
    ]
elif '"reference":"de58a90d"' in report:
    edition, start = 'cimes', 31
    names = ['Meryl'] * 3 + ['Solid Snake'] * 7 + ['Sundowner'] * 3
    styles = ['MGS1 · Déguisement Genome', 'MGS1 · Sneaking Suit bonus', 'MGS1 · Veste de la fin',
              'MGS1 · Décomposition', 'MGS1 · Smoking bonus', 'MGS1 · Totem boréal',
              'MGS2 · Lunettes de soleil', 'MGS2 · Poncho du Tanker', 'MGS2 · Rétro',
              'MGS2 · Smoking de simulation', 'Revengeance · Rhinocéros', 'Revengeance · Metal Gear',
              'Revengeance · Zombie']
else:
    edition, start = 'sommet', 19
    names = ['Crying Beauty', 'Laughing Beauty', 'Raging Beauty', 'Screaming Beauty',
             'Crying Wolf', 'Laughing Octopus', 'Raging Raven', 'Screaming Mantis',
             'Parallaxe', 'Venus', 'Éclaireur Diamond Dogs', 'XOF']
    styles = ['MGS4 · Sans armure'] * 4 + ['MGS4 · En armure'] * 4 + [
        'Station Méridien · Nouvelle génération', 'AC!D 2 · Tenue d’infiltration',
        'MGSV · Quart de pluie', 'Hôpital de Chypre · 1984']
catalog = json.loads(script.split(f'window.CQC_{edition.upper()}_ACTIONS = ')[1].split(';')[0])
rows, files = [], []
for n, (item, name, style) in enumerate(zip(catalog, names, styles, strict=True), start=start):
    sheet = item['sheet']
    assert sheet['file'] == f'assets/wardrobe-archive/releve-actions-{n:03d}.png'
    source = root / sheet['file']
    assert sha256(source.read_bytes()).hexdigest() == sheet['sha256']
    files.append(source)
    rows.append(dict(number=n, name=name, style=style, file=source.name, cells=sheet['cells']))

template = (here / 'galerie.html').read_text(encoding='utf-8')
gallery = template.replace('/*DATA*/null', json.dumps(rows, ensure_ascii=False))
stats = json.loads((here.parent / edition / 'progression.json').read_text(encoding='utf-8'))
assert all(json.dumps({k: v}, ensure_ascii=False, separators=(',', ':'))[1:-1] in report
           for k, v in stats.items()), 'Régénérer le bilan avec progression.py'
with ZipFile(sys.argv[2], 'x', compression=ZIP_DEFLATED) as output:
    output.writestr('Galerie.html', gallery)
    output.writestr('Progression.html', report)
    for source in files:
        output.write(source, source.name, compress_type=ZIP_STORED)
with ZipFile(sys.argv[2]) as output:
    assert output.testzip() is None
    assert len(output.namelist()) == 2 + len(rows)
    for src in files:
        assert output.read(src.name) == src.read_bytes()
    print('Galerie, bilan et', len(rows), 'planches vérifiés')
