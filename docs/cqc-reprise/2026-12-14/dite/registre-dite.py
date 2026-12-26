"""Croisement du classeur, des repos et des familles lues ensuite dans le jeu."""
from collections import Counter, defaultdict
import csv
import json
from pathlib import Path
import sys
import openpyxl

path = Path(sys.argv[1])
rests = defaultdict(dict)
with (path.parent / 'repos-5d1cca12.csv').open(encoding='utf-8-sig') as source:
    for row in csv.DictReader(source):
        key = (row['UID'], row['Tenue'])
        side = row['Sens']
        assert side in ('D','G') and side not in rests[key]
        rests[key][side] = [row['Fichier'], row['SHA-256'], [int(row[k]) for k in ('x','y','Largeur','Hauteur')]]
assert len(rests) == 370 and len({uid for uid,_ in rests}) == 188
assert Counter(''.join(sorted(v)) for v in rests.values()) == {'D':359, 'DG':11}
assert Counter(skin for (_,skin),v in rests.items() if 'G' in v) == {'survive':4,'cyborg':7}
# Chaque commande est commune aux variantes d’une seule et même incarnation.
scores = defaultdict(dict)
with (path.parent / 'commandes-dite.csv').open(encoding='utf-8-sig') as source:
    reader = csv.reader(source)
    next(reader)
    for uid, slot, active, a, b, c, start, end in reader:
        assert slot not in scores[uid]
        scores[uid][slot] = [[start, active, end], [int(a), int(b), int(c)]]
assert scores.keys() == {uid for uid, _ in rests} and all(len(v) == 10 for v in scores.values())
book = openpyxl.load_workbook(path, read_only=True, data_only=True)
sheet = book['Par profil']
labels = {'survive':'Dité','cyborg':'Châssis cybernétique'}
head = next(sheet.iter_rows(min_row=3,values_only=True))
columns = {key:head.index(label) for key,label in labels.items()}
counts = {}
for r in sheet.iter_rows(min_row=4, values_only=True):
    counts_here = {}
    for family,column in columns.items():
        if r[column] == '—':
            continue
        active, total = map(int,r[column].split('/'))
        assert active == total and r[-1] not in counts
        counts_here[family] = total
    if counts_here:
        counts[r[-1]] = counts_here
assert len(counts) == 381
for family, expected in [('survive',(362,369)),('cyborg',(343,345))]:
    totals = [c[family] for c in counts.values() if family in c]
    assert (len(totals),sum(totals)) == expected
assert Counter(sum(c.values()) for c in counts.values()) == {1:56, 2:317, 3:8}
# Le sélecteur et le vestiaire du jeu déterminent la famille par paire UID + ID.
rows = []
for r in book['Tenues'].iter_rows(min_row=4, values_only=True):
    uid, variant = key = r[13], r[14]
    if uid not in counts or variant == 'original':
        continue
    rows.append(dict(name=r[0], episode=r[1], label=r[2], scope=r[12], uid=uid, id=variant,
                     new=key in rests, origins=rests.get(key), score=scores.get(uid) if key in rests else None,
                     images=r[5], extras=r[7], states=r[8], moves=r[9], sets=r[10], directions=r[4]))
book.close()
assert {(r['uid'],r['id']) for r in rows if r['new']} == rests.keys()
assert len({(r['uid'],r['id']) for r in rows}) == len(rows)
print(json.dumps(dict(counts=counts,rows=rows),ensure_ascii=False))
