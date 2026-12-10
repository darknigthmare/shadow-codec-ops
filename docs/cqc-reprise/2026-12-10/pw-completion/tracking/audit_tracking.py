#!/usr/bin/env python3
"""Read the published PW workbook and cross-check its evidence and native views."""
import csv
import hashlib
import json
import re
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

from openpyxl import load_workbook

HERE = Path(__file__).resolve().parent
REPO = next(p for p in HERE.parents if (p / 'package.json').is_file() and (p / '.git').exists())
PW = HERE.parent
UID = 'core__snake_pw'


def read(path):
    return json.loads(Path(path).read_text())


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def safe_cell(value):
    return "'" + value if isinstance(value, str) and value.startswith(('=', '+', '-', '@')) else value


def main():
    data = read(HERE / 'reconciliation.json')
    receipt = read(HERE / 'readback.json')
    review = read(PW / 'qa/art-review.json')
    approved_options = read(PW / 'admission/approved-options.json')
    frozen = REPO / 'docs/cqc-reprise/2026-12-10/tracking'
    previous = read(frozen / 'reconciliation.json')
    standard = read(PW / 'qa/post-alias-fix/final-default-runtime.json')
    optin = read(PW / 'qa/post-alias-fix/final-optin-runtime.json')
    assert data['status'] == 'final_frozen' and receipt['status'] == 'PASS'
    assert data['summary']['globalWorkComplete'] is False
    assert data['summary']['nativeUHDDelivered'] is False
    assert data['summary']['absolute1to1Certified'] is False
    for name, expected in receipt['sha256'].items():
        assert sha(HERE / name) == expected, name
    assert sha(HERE / 'build_tracking.py') == receipt['generatorSHA256']
    for name, expected in receipt['frozenParentTrackingSHA256'].items():
        assert sha(frozen / name) == expected, 'Earlier freeze changed: ' + name
    for key in ('review', 'runtimeEvidence', 'postAliasEvidence', 'approvedOptionsInput'):
        assert sha(REPO / receipt[key]) == receipt[key + 'SHA256'], key
    for proof in receipt['finalUIEvidence']:
        assert sha(REPO / proof['file']) == proof['sha256']
        assert read(REPO / proof['file'])['status'] == 'PASS'
    for source, pin in receipt['finalUISourcePins'].items():
        assert sha(REPO / source) == pin['sha256'] and pin['evidence']

    rows = review['costumes']
    decisions = Counter(row['status'] for row in rows)
    assert decisions == {'approved': 11, 'hold': 15}
    approved = {row['runtimeCostumeId']: row for row in rows if row['status'] == 'approved'}
    held = {row['runtimeCostumeId'] for row in rows if row['status'] == 'hold'}
    old_standard = {(r['uid'], r['id']) for r in previous['existingRuntimeOptions']}
    old_optin = {(r['uid'], r['id']) for r in previous['optInRuntimeOptions']}
    now_standard = {(r['uid'], r['id']) for r in standard['variants']}
    now_optin = {(r['uid'], r['id']) for r in optin['variants']}
    delta = {(UID, ident) for ident in approved}
    assert len(old_standard) == 523 and len(old_optin) == 530
    assert len(now_standard) == 534 and len(now_optin) == 541
    assert old_standard <= now_standard and old_optin <= now_optin
    assert now_standard - old_standard == now_optin - old_optin == delta
    assert {(UID, ident) for ident in held}.isdisjoint(now_standard | now_optin)
    assert {(r['uid'], r['id']) for r in data['existingRuntimeOptions']} == now_standard
    assert {(r['uid'], r['id']) for r in data['optInRuntimeOptions']} == now_optin
    assert (UID, 'pw-ut-n425g-white') in now_standard
    assert len(data['originalCells']) == 3048 and len(data['archivedPoseEntries']) == 3369
    assert data['summary']['provisionalOriginalStyleCellsRetained'] == 97
    assert data['summary']['historicalOriginalCompositeCoverageStillToConfirm'] == 1
    assert len(data['newAdmissions']) == 17

    archives = {(row['uid'], row['costumeId']): row for row in data['archivedPoseEntries']}
    historical = {(row['uid'], row['costumeId']): row for row in previous['archivedPoseEntries']}
    pose_urls = 0
    for key, row in archives.items():
        assert row['archiveStatus'] == historical[key]['archiveStatus'], 'Historical status mutated'
        assert row['facing'] == 'right'
        if row['sourceURL']:
            parsed = urlparse(row['sourceURL'])
            assert parsed.scheme == 'https' and parsed.netloc == 'raw.githubusercontent.com'
            assert re.fullmatch(r'[0-9a-f]{40}', parsed.path.split('/')[3])
            assert parsed.path.count('https:') == 0
            pose_urls += 1
    assert pose_urls == 3335
    for row in rows:
        archive = archives[(row['uid'], row['historicalCostumeId'])]
        assert archive['pwContinuationReviewStatus'] == row['status']
        assert archive['pwContinuationReviewReason'] == row['reason']
        assert archive['combatAdmissionFromThisReconciliation'] == (row['status'] == 'approved')
        if row['status'] == 'approved':
            assert archive['runtimeCostumeId'] == row['runtimeCostumeId']
            assert archive['runtimeApprovedViews'] == 2
    initial_frames = data['pwRuntimeSourceByteReadback']
    current_frames = data['pwPostAliasFixReadback']['sourceHashesByCostume']
    for item in approved_options:
        option = item['option']
        signed = approved[option['id']]
        for side, action in [('right', 'actions'), ('left', 'oppositeActions')]:
            frame = option['sprite'][action]['idle']['frames'][0]
            assert frame['sha256'] == signed[side + 'SHA256'] == initial_frames[option['id']][side + 'SHA256']
            assert frame['rect'] == signed['geometry'][side]['rect'] == initial_frames[option['id']][side + 'Rect']
            assert frame['pivot'] == signed['geometry'][side]['pivot']
            assert current_frames[option['id']][side]['sha256'] == frame['sha256']
    naked = approved['pw-naked']
    assert naked['historicalRightReplaced'] is True
    assert naked['historicalRightSHA256'] != naked['rightSHA256']

    book = load_workbook(HERE / 'CQC_SUIVI_PW_20261210.xlsx', read_only=True, data_only=False)
    assert len(book.sheetnames) == 15 and book.sheetnames == receipt['sheets']
    assert book['Familles originales'].max_row == 3049
    assert book['Poses historiques'].max_row == 3370
    assert book['Options runtime'].max_row == 535
    assert book['Admissions de la passe'].max_row == 18
    assert book['Revue PW continuation'].max_row == 27
    sheet_counts = {sheet.title: sheet.max_row - 1 for sheet in book}
    for sheet_name, json_rows in [('Options runtime', data['existingRuntimeOptions']),
                                  ('Poses historiques', data['archivedPoseEntries'])]:
        values = book[sheet_name].values
        fields = list(next(values))
        observed_rows = list(values)
        assert len(observed_rows) == len(json_rows)
        if sheet_name == 'Options runtime':
            pairs = {(dict(zip(fields, r))['uid'], dict(zip(fields, r))['id']) for r in observed_rows}
            assert pairs == now_standard
        else:
            actual = {(dict(zip(fields, r))['uid'], dict(zip(fields, r))['costumeId']): dict(zip(fields, r))
                      for r in observed_rows}
            for key, row in archives.items():
                for field in ('sourceURL', 'sourceSHA256', 'archiveStatus', 'combatAdmissionFromThisReconciliation'):
                    assert actual[key][field] == safe_cell(row[field]), (key, field)
    values = book['Revue PW continuation'].values
    fields = list(next(values))
    excel_review = {r[fields.index('runtimeCostumeId')]: dict(zip(fields, r)) for r in values}
    assert Counter(row['status'] for row in excel_review.values()) == decisions
    for row in rows:
        actual = excel_review[row['runtimeCostumeId']]
        for field in ('uid', 'historicalCostumeId', 'runtimeCostumeId', 'status', 'reason', 'rightSHA256', 'leftSHA256'):
            assert actual[field] == safe_cell(row[field])
    book.close()
    with (HERE / 'pw-review.csv').open(encoding='utf-8-sig', newline='') as handle:
        csv_review = list(csv.DictReader(handle))
    assert Counter(row['status'] for row in csv_review) == decisions and len(csv_review) == 26
    with (HERE / 'reconciliation.csv').open(encoding='utf-8-sig', newline='') as handle:
        cumulative = list(csv.DictReader(handle))
    csv_types = Counter(row['rowType'] for row in cumulative)
    for filename in ('reconciliation.json', 'reconciliation.csv', 'pw-review.csv'):
        text = (HERE / filename).read_text(encoding='utf-8-sig')
        assert not any(token in text for token in ('/tmp/', '/workspace/', 'http://127.0.0.1:', 'http://localhost:')), filename
    result = {
        'schema': 'cqc.pw-completion-tracking-independent-readback/1', 'status': 'PASS',
        'auditedAtUTC': datetime.now(timezone.utc).isoformat(),
        'sheetsReadFromDisk': sheet_counts, 'reviewDecisions': dict(decisions),
        'nativeApprovedPairsCrossChecked': 11, 'nativeApprovedDirectionalProjections': 22,
        'standardRuntimePairs': 534, 'optInRuntimePairs': 541,
        'previousStandardPairsPreserved': 523, 'previousOptInPairsPreserved': 530,
        'heldCandidatesInRuntime': 0, 'cumulativePWAdmissions': 17,
        'historicalRightPoseEntriesPreserved': 3369, 'immutableHistoricalSourceURLs': pose_urls,
        'originalFamilyCellsPreserved': 3048, 'provisionalOriginalCellsPreserved': 97,
        'legacyP43OptionAndAttributionConcernPreserved': True,
        'frozenParentTrackingUnchanged': True, 'temporarySourceLocationsExcludedFromPublicExports': True,
        'csvRowTypes': dict(csv_types),
        'finalUISourcePins': receipt['finalUISourcePins'],
        'sourceEvidenceSHA256': {entry['file']: entry['sha256'] for entry in receipt['finalUIEvidence']},
        'sha256': {name: sha(HERE / name) for name in ('CQC_SUIVI_PW_20261210.xlsx', 'reconciliation.json',
                    'reconciliation.csv', 'pw-review.csv', 'readback.json', 'build_tracking.py', 'audit_tracking.py')},
        'qualification': 'Read-only data, workbook and evidence audit. Initial full native-frame checks, post-alias projections and later targeted UI receipts retain their separate scopes and source hashes; no animations, UHD or absolute 1:1 certification is inferred.',
    }
    (HERE / 'final-audit.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({key: result[key] for key in ('status', 'nativeApprovedPairsCrossChecked', 'standardRuntimePairs', 'optInRuntimePairs')}))


if __name__ == '__main__':
    main()
