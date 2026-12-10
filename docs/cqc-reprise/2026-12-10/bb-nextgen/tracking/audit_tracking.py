#!/usr/bin/env python3
"""Reopen BB delivery files and independently verify the frozen PW inheritance."""
import csv
import hashlib
import json
import zipfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from openpyxl import load_workbook
from PIL import Image

HERE = Path(__file__).resolve().parent
REPO = next(p for p in HERE.parents if (p / 'package.json').is_file() and (p / '.git').exists())
PRIOR = HERE.parent.parent / 'pw-completion/tracking'


def read(path):
    return json.loads(Path(path).read_text())


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def main():
    data = read(HERE / 'reconciliation.json')
    receipt = read(HERE / 'readback.json')
    prior = read(PRIOR / 'reconciliation.json')
    frozen = read(HERE / 'prior-freeze-sha256.json')
    assert data['status'] == 'final_frozen' and receipt['status'] == 'PASS'
    for path, digest in frozen['files'].items():
        assert sha(PRIOR / path) == digest, path
    for name, digest in receipt['outputSHA256'].items():
        assert sha(HERE / name) == digest, name
    assert sha(HERE / 'build_tracking.py') == receipt['generatorSHA256']
    assert data['originalCells'] == prior['originalCells']
    assert data['archivedPoseEntries'] == prior['archivedPoseEntries']
    assert data['newAdmissions'] == prior['newAdmissions'] and len(data['newAdmissions']) == 17
    assert len(data['originalCells']) == 3048 and len(data['archivedPoseEntries']) == 3369
    assert data['priorFrozenSummary'] == prior['summary']
    summary = data['summary']
    assert summary['originalStyleEvidenceProvisional'] == summary['provisionalOriginalStyleCellsRetained'] == 97
    assert summary['originalRuntimeRequestsWithoutCurrentCoverageConfirmation'] == summary['missingNativeArtRequestsUnchanged'] == 2179
    assert summary['globalWorkComplete'] is False and summary['absolute1to1Certified'] is False
    assert summary['nativeUHDDelivered'] is False and summary['oldOriginalEvidenceRecertified'] == 0
    bb = data['bbNextgen']
    approved = {(row['uid'], row['runtimeCostumeId']) for row in bb['decisions'] if row['status'] == 'approved'}
    assert len(bb['decisions']) == 8
    assert len(approved) == summary['nextgenRequestsCoveredByNewOption'] == summary['bbNewRuntimeOptions']
    assert len(bb['nativeImages']) == 2 * len(approved)
    assert len({image['sha256'] for image in bb['nativeImages']}) == len(bb['nativeImages'])
    assert len({image['file'] for image in bb['nativeImages']}) == len(bb['nativeImages'])
    before = {(row['uid'], row['id']) for row in prior['existingRuntimeOptions']}
    before_optin = {(row['uid'], row['id']) for row in prior['optInRuntimeOptions']}
    now = {(row['uid'], row['id']) for row in data['existingRuntimeOptions']}
    now_optin = {(row['uid'], row['id']) for row in data['optInRuntimeOptions']}
    assert len(before) == 534 and len(before_optin) == 541
    assert before <= now and before_optin <= now_optin
    assert now - before == now_optin - before_optin == approved
    assert len(now) == summary['runtimePairsObserved'] and len(now_optin) == summary['optInRuntimePairsObserved']
    assert (summary['runtimeProfilesObserved'], summary['optInRuntimeProfilesObserved']) == (380, 381)
    for overlay in bb['coverageOverlay']:
        assert overlay['priorOriginalEvidenceRemainsProvisional'] is True
        assert overlay['oldOriginalAlreadyPlayable'] is True
        assert overlay['absolute1to1Certified'] is False
    for proof in bb['sourceEvidence']:
        assert sha(REPO / proof['file']) == proof['sha256'], proof['file']
    for source, digest in bb['runtimeEvidence']['sourceHashes'].items():
        assert sha(REPO / source) == digest, source
    assert bb['liveUIEvidence']['artReviewSHA256'] == bb['artReviewSHA256']
    assert all(case['status'] == 'PASS' for case in bb['liveUIEvidence']['cases'])
    assert sum(len(case['wardrobeSelections']) for case in bb['liveUIEvidence']['cases']) == 48
    for row in bb['decisions']:
        for reference in row['sources']:
            assert not reference.get('url') or reference['url'].startswith('https://')
            assert sha(REPO / reference['file']) == reference['sha256']
        producer = row.get('producerGenerationEvidence')
        if producer:
            assert sha(REPO / producer['file']) == producer['sha256']
    for image in bb['nativeImages']:
        path = REPO / image['file']
        assert sha(path) == image['sha256'] == sha(REPO / image['candidateFile'])
        with Image.open(path) as native:
            assert list(native.size) == image['nativeDimensions']
        assert max(image['nativeDimensions']) < 3840
        assert image['nativeUHD'] is False and image['staticOnly'] is True
    original_sheets = read(HERE.parent / 'qa/original-inventory.json')['originalRows']
    checked_originals = 0
    for original in original_sheets:
        for native in original['directions'].values():
            assert sha(REPO / native['file']) == native['sha256']
            checked_originals += 1
    assert checked_originals == receipt['originalSheetsPreservedBySHA'] == 16
    workbook = HERE / receipt['book']
    oldbook = PRIOR / 'CQC_SUIVI_PW_20261210.xlsx'
    with zipfile.ZipFile(oldbook) as old, zipfile.ZipFile(workbook) as current:
        altered = {'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', '[Content_Types].xml'}
        preserved = [name for name in old.namelist() if name not in altered]
        assert len(preserved) == receipt['frozenZIPMembersPreservedByteForByte']
        assert all(old.read(name) == current.read(name) for name in preserved)
    book = load_workbook(workbook, read_only=True, data_only=False)
    assert book.sheetnames == receipt['sheets'] and len(book.sheetnames) == 20
    assert book.active.title == receipt['openingSheet'] == 'BB bilan actuel'
    assert book['Familles originales'].max_row == 3049
    assert book['Poses historiques'].max_row == 3370
    assert book['Options runtime'].max_row == 535  # Earlier observation intentionally frozen.
    assert book['Admissions de la passe'].max_row == 18
    assert book['BB huit décisions'].max_row == 9
    assert book['BB PNG natifs'].max_row == 1 + 2 * len(approved)
    assert book['BB options actuelles'].max_row == len(now) + 1
    values = book['BB huit décisions'].values
    fields = next(values)
    excel = {row[fields.index('uid')]: dict(zip(fields, row)) for row in values}
    for row in bb['decisions']:
        for key in ('uid', 'runtimeCostumeId', 'status', 'reason', 'rightSHA256', 'leftSHA256', 'newIdentity', 'newOfficialAlternateOutfit', 'oldOriginalRecertified'):
            assert excel[row['uid']].get(key) == row.get(key), (row['uid'], key)
    values = book['BB options actuelles'].values
    fields = next(values)
    assert {(row[fields.index('uid')], row[fields.index('id')]) for row in values} == now
    book.close()
    for name, count in [('bb-review.csv', 8), ('native-images.csv', 2 * len(approved))]:
        path = HERE / name
        assert b'\r\n' not in path.read_bytes()
        with path.open(encoding='utf-8-sig', newline='') as handle:
            assert len(list(csv.DictReader(handle))) == count
    with (HERE / 'reconciliation.csv').open(encoding='utf-8-sig', newline='') as handle:
        csvrows = list(csv.DictReader(handle))
    with (PRIOR / 'reconciliation.csv').open(encoding='utf-8-sig', newline='') as handle:
        oldrows = list(csv.DictReader(handle))
    assert len(csvrows) == len(oldrows) + 8
    for before_row, after_row in zip(oldrows, csvrows):
        assert all(after_row[key] == value for key, value in before_row.items())
    assert Counter(row['rowType'] for row in csvrows)['bb-nextgen-style'] == 8
    banned = ('/' + 'tmp/', '/' + 'workspace/', '/' + 'home/', '/' + 'Users/', 'http://127.0.0.1:', 'http://localhost:')
    for path in HERE.iterdir():
        if path.is_file() and path.suffix in {'.json', '.csv', '.md'}:
            text = path.read_text(encoding='utf-8-sig')
            assert not any(token in text for token in banned), path.name
    report = {'schema': 'cqc.bb-nextgen-tracking-independent-readback/1', 'status': 'PASS',
              'auditedAtUTC': datetime.now(timezone.utc).isoformat(), 'sheets': receipt['sheets'],
              'frozenPWSheetsPreservedExactly': 15, 'oldPWFilesUnchanged': len(frozen['files']),
              'approvedNewStyleOptions': len(approved), 'newCharacters': 0, 'newOfficialOutfits': 0,
              'standardPairs': len(now), 'optInPairs': len(now_optin), 'originalEvidenceStillProvisional': 97,
              'missingNativeRequestsUnchanged': 2179, 'nativePNGViews': len(bb['nativeImages']),
              'originalSheetsUnchangedBySHA': checked_originals,
              'priorCanonicalPWAdmissionsPreserved': 17, 'historicalCSVRowsPreserved': len(oldrows),
              'nativeSHAAndDimensionsPASS': True, 'publicPathsOnly': True,
              'workbookSHA256': sha(workbook), 'reconciliationSHA256': sha(HERE / 'reconciliation.json')}
    (HERE / 'final-audit.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(report))


if __name__ == '__main__':
    main()
