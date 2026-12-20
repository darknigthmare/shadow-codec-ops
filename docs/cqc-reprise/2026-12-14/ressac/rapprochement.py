"""Relever les gestes des tenues citées dans l’audit de décembre."""
import argparse
import csv
import io
import re
from collections import Counter, defaultdict
from pathlib import Path

from openpyxl import load_workbook


HERE = Path(__file__).resolve().parent
AUDIT = HERE.parents[2] / "audit-cqc-2026-10-23"
REGISTER = HERE.parent / "registre"
OUTPUT = HERE / "rapprochement.csv"


def records(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def indexed(rows, *columns):
    result = {}
    for row in rows:
        key = tuple(row[name] for name in columns)
        if key in result:
            raise ValueError(f"Clé en double {key}")
        result[key] = row
    return result


def sheet(book, title):
    rows = book[title].iter_rows(min_row=3, values_only=True)
    names = next(rows)
    return indexed((dict(zip(names, row, strict=True)) for row in rows),
                   "UID", "Identifiant de tenue")


def candidates(entry, target):
    # Le fichier 35 donne l’UID de la cible. Un UID explicite du 37
    # désigne toujours le candidat cité, y compris en cas de désaccord.
    reason, proof = entry["preuve"].split(" : ", 1)
    if " / " in proof:
        uid, proof = proof.split(" / ", 1)
    else:
        uid = target["uid"]
        marker = reason.split(" sur UID ")[-1]
        if "__" in marker and marker != uid:
            raise ValueError(f"UID inattendu pour {entry['id']}")
    if "partiels" in reason:
        options = proof.split(" ; ", 1)[0].split("; ")
        pairs = (option.rstrip(")").split(" (", 1) for option in options)
    else:
        pairs = [proof.split(" ; ", 1)]
    for costume, state in pairs:
        if not re.fullmatch(r"[a-z0-9-]+", costume):
            raise ValueError(f"Identifiant inattendu pour {entry['id']} {costume}")
        yield (uid, costume), state.split(",", 1)[0], reason


def collect():
    targets = indexed(records(AUDIT / "35_COSTUMES_CANDIDATS_UID.csv"), "id")
    entries = indexed(records(AUDIT / "37_CANDIDATS_A_VALIDER.csv"), "id")
    previous = indexed(records(REGISTER / "avant-531993f6.csv"), "UID", "Identifiant de tenue")
    book = load_workbook(REGISTER / "CQC-Animations-20261214.xlsx", read_only=True, data_only=True)
    try:
        current = sheet(book, "Tenues")
        remaining = sheet(book, "À animer")
    finally:
        book.close()

    official = Counter(uid for (uid, _), row in remaining.items() if row["Type"] == "OF")
    waiting = Counter()
    states = defaultdict(set)
    totals = Counter()
    data = io.StringIO(newline="")
    out = csv.writer(data, lineterminator="\n")
    out.writerow(["ID historique", "Opus", "Référence", "UID cible (35)", "UID candidat (37)",
                  "Identifiant de tenue", "Concordance des UID", "Méthode de proposition",
                  "Tenue du registre", "Support historique", "Support actuel", "Images",
                  "Hors repos", "États sur 6", "Commandes sur 10", "Accès"])
    seen = set()
    conflicts = Counter()
    for key, entry in entries.items():
        target = targets[key]
        if entry["categorie"] != "costumes" or any(entry[k] != target[k] for k in ("opus", "reference")):
            raise ValueError(f"Cible incohérente {key}")
        for pair, before, reason in candidates(entry, target):
            uid, costume = pair
            if pair in seen or before != previous[pair]["Support"]:
                raise ValueError(f"Doublon ou référence historique incohérente {pair}")
            seen.add(pair)
            row = current[pair]
            now = row["Support"]
            if now == "Repos seul":
                if remaining[pair]["Type"] != "OF":
                    raise ValueError(f"Catégorie à vérifier {pair}")
                waiting[uid] += 1
            elif now != "Poses multiples" or pair in remaining:
                raise ValueError(f"Support à vérifier {pair}")
            states[key].add(now)
            totals[before, now] += 1
            if uid != target["uid"]:
                conflicts[entry["id"]] += 1
            elif costume not in target["identifiants_candidats"].split("; "):
                raise ValueError(f"Option absente du fichier 35 {pair}")
            concordance = "Identiques" if uid == target["uid"] else "Écart à examiner"
            out.writerow([entry["id"], entry["opus"], entry["reference"], target["uid"], uid,
                          costume, concordance, reason, row["Tenue"], before, now, row["Images"],
                          row["Hors repos"], row["États sur 6"], row["Commandes sur 10"], row["Accès"]])

    print(len(states), "cibles,", len(seen), "couples UID et tenue,", waiting.total(), "au repos")
    for (before, now), number in totals.items():
        print(before, "→", now, number)
    for status, number in Counter(tuple(sorted(values)) for values in states.values()).items():
        print(number, "cible avec" if number == 1 else "cibles avec", " et ".join(status))
    for ident, count in conflicts.items():
        print(ident, "écart entre UID cible et UID candidat pour", count, "tenues")
    print(official.total(), "tenues officielles ou adaptées au repos dans le registre")
    for uid, count in official.most_common(3):
        print(uid, waiting[uid], "citées sur", count)
    return data.getvalue().encode("utf-8-sig")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Comparer au CSV sans le modifier")
    args = parser.parse_args()
    result = collect()
    if args.check:
        if result != OUTPUT.read_bytes():
            raise SystemExit("Le CSV diffère du registre ou des candidatures.")
    else:
        OUTPUT.write_bytes(result)
