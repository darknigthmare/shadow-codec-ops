"""Croisement du classeur, des repos Insigne et des familles lues ensuite dans le jeu."""
from collections import Counter, defaultdict
import csv
import json
from pathlib import Path
import sys
import openpyxl

path = Path(sys.argv[1])
rests = defaultdict(dict)
with (path.parent / 'repos-7264f42a.csv').open(encoding='utf-8-sig') as source:
    for row in csv.DictReader(source):
        key = (row['UID'], row['Tenue'])
        side = row['Sens']
        assert side in ('D','G') and side not in rests[key]
        rests[key][side] = [row['Fichier'], row['SHA-256'], [int(row[k]) for k in ('x','y','Largeur','Hauteur')]]
assert len(rests) == 202 and len({uid for uid,_ in rests}) == 29
assert Counter(''.join(sorted(v)) for v in rests.values()) == {'D':178, 'G':3, 'DG':21}
book = openpyxl.load_workbook(path, read_only=True, data_only=True)
sheet = book['Par profil']
column = next(sheet.iter_rows(min_row=3,values_only=True)).index('Officielle ou adaptée')
counts = {}
for r in sheet.iter_rows(min_row=4, values_only=True):
    if r[column] == '—':
        continue
    active, total = map(int,r[column].split('/'))
    assert active == total and r[-1] not in counts
    counts[r[-1]] = total
assert len(counts) == 80 and sum(counts.values()) == 415

# Le préfixe de la tenue ne permet pas de reconnaître toutes les entrées OF.
# Le sélecteur et le vestiaire du jeu déterminent la famille par paire UID + ID.
rows = []
for r in book['Tenues'].iter_rows(min_row=4, values_only=True):
    uid, variant = key = r[13], r[14]
    if uid not in counts or variant == 'original':
        continue
    rows.append(dict(name=r[0], episode=r[1], label=r[2], scope=r[12], uid=uid, id=variant,
                     new=key in rests, origins=rests.get(key), images=r[5], extras=r[7],
                     states=r[8], moves=r[9], sets=r[10], directions=r[4]))
book.close()
assert {(r['uid'],r['id']) for r in rows if r['new']} == rests.keys()
assert len({(r['uid'],r['id']) for r in rows}) == len(rows)
print(json.dumps(dict(counts=counts,rows=rows),ensure_ascii=False))
