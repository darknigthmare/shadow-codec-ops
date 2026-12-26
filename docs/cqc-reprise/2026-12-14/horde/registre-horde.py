"""Lecture sans modification du registre actif de CQC Versus."""
import csv
import json
from pathlib import Path
import re
import sys
import openpyxl

book = openpyxl.load_workbook(sys.argv[1], read_only=True, data_only=True)
with (Path(__file__).parent / '../registre/repos-219211f4.csv').open(encoding='utf8') as f:
    new = {(r['UID'], r['Tenue']) for r in csv.DictReader(f)}
assert len(new) == 190
records = []
for r in book['Tenues'].iter_rows(min_row=4, values_only=True):
    if re.search('zombi', r[-1], re.I) or re.search('zombi', r[2], re.I):
        records.append(dict(name=r[0], episode=r[1], label=r[2], scope=r[12], uid=r[13], id=r[14],
                            family=r[14] in ('zombie', 'zombie-archive', 'oc-zombie-atelier'),
                            new=(r[13],r[14]) in new, images=r[5], extras=r[7], states=r[8], moves=r[9], sets=r[10], directions=r[4]))
book.close()
family = [r for r in records if r['family']]
assert len(records) == 375 and len(family) == len({r['uid'] for r in family}) == 374
assert {(r['uid'], r['id']) for r in family if r['new']} == new
assert all(r['states'] == 6 and r['moves'] == 10 for r in records)
assert len({(i['uid'],i['id']) for i in records}) == len(records)
print(json.dumps(records,ensure_ascii=False))
