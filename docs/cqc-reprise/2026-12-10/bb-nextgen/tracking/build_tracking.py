#!/usr/bin/env python3
"""Append BB style evidence without rewriting the fifteen frozen PW worksheets."""
import argparse
import copy
import csv
import hashlib
import json
import sys
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse
from xml.etree import ElementTree as ET

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
REPO = next(p for p in HERE.parents if (p / 'package.json').is_file() and (p / '.git').exists())
SCOPE = HERE.parent
PRIOR = SCOPE.parent / 'pw-completion/tracking'
BOOK = 'CQC_SUIVI_BB_NEXTGEN_20261210.xlsx'
NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
PKG = 'http://schemas.openxmlformats.org/package/2006/relationships'
CT = 'http://schemas.openxmlformats.org/package/2006/content-types'


def read(path):
    return json.loads(Path(path).read_text())


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def rel(path):
    return Path(path).resolve().relative_to(REPO).as_posix()


def write_json(path, value):
    Path(path).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


def flat(value):
    if isinstance(value, (dict, list)):
        return json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    return value


def portable(value):
    """Evidence may refer only to repository files or public references."""
    if isinstance(value, dict):
        return {k: portable(v) for k, v in value.items()}
    if isinstance(value, list):
        return [portable(v) for v in value]
    if isinstance(value, str):
        if value.startswith(str(REPO) + '/'):
            return rel(value)
        if value.startswith(('http://127.0.0.1:', 'http://localhost:')):
            return urlparse(value).path
        for root in ('/' + 'tmp/', '/' + 'workspace/', '/' + 'home/', '/' + 'Users/'):
            assert root not in value, 'Nonportable evidence string'
    return value


def file_proof(path, role):
    path = Path(path)
    if not path.is_absolute():
        path = REPO / path
    result = {'file': rel(path), 'sha256': sha(path), 'bytes': path.stat().st_size, 'role': role}
    if path.suffix.lower() == '.png':
        from PIL import Image
        with Image.open(path) as image:
            result['nativeDimensions'] = list(image.size)
            result['mode'] = image.mode
    return result


def check_prior():
    expected = read(HERE / 'prior-freeze-sha256.json')
    observed = {relpath: sha(PRIOR / relpath) for relpath in expected['files']}
    assert observed == expected['files'], 'The earlier frozen tracking changed'
    actual = {p.relative_to(PRIOR).as_posix() for p in PRIOR.rglob('*')
              if p.is_file() and '__pycache__' not in p.parts}
    assert actual == set(expected['files'])
    return expected


def native_path(value):
    path = Path(value)
    if path.is_absolute():
        path.relative_to(REPO)
        return path
    if value.startswith('assets/'):
        return REPO / 'public/cqc' / value
    return REPO / value


def snapshot(path, expected_profiles):
    data = read(path)
    pairs = {(r['uid'], r['id']) for r in data['variants']}
    assert len(pairs) == data['costumePairs']
    assert data['fighters'] == expected_profiles
    datetime.fromisoformat(data['observedAtUTC'].replace('Z', '+00:00'))
    return data, pairs


def excel_text(value):
    value = flat(value)
    if isinstance(value, str) and value.startswith(('=', '+', '-', '@')):
        return "'" + value
    return value


def column(index):
    value = ''
    while index:
        index, rem = divmod(index - 1, 26)
        value = chr(65 + rem) + value
    return value


def worksheet_xml(rows):
    root = ET.Element('worksheet', xmlns=NS)
    dimension = f'A1:{column(len(rows[0]))}{len(rows)}'
    ET.SubElement(root, 'dimension', ref=dimension)
    views = ET.SubElement(root, 'sheetViews')
    view = ET.SubElement(views, 'sheetView', workbookViewId='0')
    ET.SubElement(view, 'pane', ySplit='1', topLeftCell='A2', activePane='bottomLeft', state='frozen')
    ET.SubElement(view, 'selection', pane='bottomLeft', activeCell='A2', sqref='A2')
    ET.SubElement(root, 'sheetFormatPr', defaultRowHeight='15')
    cols = ET.SubElement(root, 'cols')
    for i in range(1, len(rows[0]) + 1):
        ET.SubElement(cols, 'col', min=str(i), max=str(i), width='28', customWidth='1')
    body = ET.SubElement(root, 'sheetData')
    for i, values in enumerate(rows, 1):
        row = ET.SubElement(body, 'row', r=str(i))
        for j, raw in enumerate(values, 1):
            value = excel_text(raw)
            if value is None:
                continue
            attrs = {'r': column(j) + str(i)}
            if i == 1:
                attrs['s'] = '1'  # The header style already exists in the frozen workbook.
            cell = ET.SubElement(row, 'c', attrs)
            if isinstance(value, bool):
                cell.set('t', 'b')
                ET.SubElement(cell, 'v').text = '1' if value else '0'
            elif isinstance(value, (int, float)):
                cell.set('t', 'n')
                ET.SubElement(cell, 'v').text = str(value)
            else:
                cell.set('t', 'inlineStr')
                text = ET.SubElement(ET.SubElement(cell, 'is'), 't')
                text.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
                text.text = str(value)
    ET.SubElement(root, 'autoFilter', ref=dimension)
    return ET.tostring(root, encoding='utf-8', xml_declaration=True)


def table(records, fields=None):
    fields = fields or list(dict.fromkeys(key for row in records for key in row))
    return [fields] + [[row.get(key) for key in fields] for row in records]


def append_book(sheets):
    """Copy original ZIP members, changing only workbook append metadata."""
    source = PRIOR / 'CQC_SUIVI_PW_20261210.xlsx'
    with zipfile.ZipFile(source) as old:
        members = {name: old.read(name) for name in old.namelist()}
    workbook = ET.fromstring(members['xl/workbook.xml'])
    sheet_list = workbook.find('{' + NS + '}sheets')
    assert len(sheet_list) == 15
    original_names = [row.attrib['name'] for row in sheet_list]
    for view in workbook.findall('{' + NS + '}bookViews/{' + NS + '}workbookView'):
        view.set('activeTab', '15')
        view.set('firstSheet', '15')
    relationships = ET.fromstring(members['xl/_rels/workbook.xml.rels'])
    types = ET.fromstring(members['[Content_Types].xml'])
    next_rel = max(int(row.attrib['Id'][3:]) for row in relationships) + 1
    for index, (name, rows) in enumerate(sheets.items(), 16):
        rid = 'rId' + str(next_rel)
        next_rel += 1
        ET.SubElement(sheet_list, '{' + NS + '}sheet',
                      {'name': name, 'sheetId': str(index), 'state': 'visible', '{' + REL + '}id': rid})
        target = '/xl/worksheets/sheet' + str(index) + '.xml'
        ET.SubElement(relationships, '{' + PKG + '}Relationship',
                      {'Type': REL + '/worksheet', 'Target': target, 'Id': rid})
        ET.SubElement(types, '{' + CT + '}Override',
                      {'PartName': target, 'ContentType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml'})
        members[target.lstrip('/')] = worksheet_xml(rows)
    altered = {'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', '[Content_Types].xml'}
    members['xl/workbook.xml'] = ET.tostring(workbook, encoding='utf-8', xml_declaration=True)
    members['xl/_rels/workbook.xml.rels'] = ET.tostring(relationships, encoding='utf-8', xml_declaration=True)
    members['[Content_Types].xml'] = ET.tostring(types, encoding='utf-8', xml_declaration=True)
    # All fifteen sheet XMLs, styles, dimensions, panes and old cell strings remain exact.
    with zipfile.ZipFile(HERE / BOOK, 'w', compression=zipfile.ZIP_DEFLATED) as out:
        for name, value in members.items():
            out.writestr(name, value)
    from openpyxl import load_workbook
    book = load_workbook(HERE / BOOK, read_only=True, data_only=False)
    assert book.sheetnames == original_names + list(sheets)
    for name, rows in sheets.items():
        actual = list(book[name].values)
        expected = [tuple(excel_text(value) for value in row) for row in rows]
        assert actual == expected, 'Excel cell readback mismatch: ' + name
    readback = {'sheets': book.sheetnames, 'addedSheetRows': {k: len(v) - 1 for k, v in sheets.items()},
                'everyNewCellReopenedAndCompared': True, 'openingSheet': book.sheetnames[15]}
    book.close()
    with zipfile.ZipFile(source) as old, zipfile.ZipFile(HERE / BOOK) as new:
        unchanged = [name for name in old.namelist() if name not in altered]
        assert all(old.read(name) == new.read(name) for name in unchanged)
        readback['frozenZIPMembersPreservedByteForByte'] = len(unchanged)
        readback['frozenWorksheetXMLSHA256'] = {
            name: hashlib.sha256(new.read(name)).hexdigest() for name in unchanged
            if name.startswith('xl/worksheets/') and name.endswith('.xml')}
    assert len(readback['frozenWorksheetXMLSHA256']) == 15
    return readback


def csv_write(path, records, fields=None):
    fields = fields or list(dict.fromkeys(key for row in records for key in row))
    with Path(path).open('w', encoding='utf-8-sig', newline='') as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, lineterminator='\n')
        writer.writeheader()
        writer.writerows({key: flat(row.get(key)) for key in fields} for row in records)
    assert b'\r\n' not in Path(path).read_bytes()
    with Path(path).open(encoding='utf-8-sig', newline='') as handle:
        actual = list(csv.DictReader(handle))
    expected = [{key: '' if row.get(key) is None else str(flat(row[key])) for key in fields} for row in records]
    assert actual == expected


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--standard', required=True, type=Path)
    parser.add_argument('--optin', required=True, type=Path)
    parser.add_argument('--runtime-evidence', type=Path, default=SCOPE / 'admission/runtime-evidence.json')
    parser.add_argument('--ui-evidence', type=Path, default=SCOPE / 'qa/live-ui-report.json')
    parser.add_argument('--final-verification', required=True, type=Path)
    args = parser.parse_args()
    frozen = check_prior()
    prior = read(PRIOR / 'reconciliation.json')
    selection = read(SCOPE / 'input/selection.json')['rows']
    assert len(selection) == len({r['uid'] for r in selection}) == 8
    review = read(SCOPE / 'qa/art-review.json')
    decisions = review['costumes']
    by_uid = {r['uid']: r for r in decisions}
    assert set(by_uid) == {r['uid'] for r in selection}
    assert len(decisions) == 8 and all(r['status'] in {'approved', 'hold', 'rejected'} for r in decisions)
    admissions = read(SCOPE / 'admission/approved-options.json')
    admitted = {(r['uid'], r['option']['id']): r['option'] for r in admissions}
    approved = {(r['uid'], r['runtimeCostumeId']) for r in decisions if r['status'] == 'approved'}
    assert set(admitted) == approved
    old_standard, before = snapshot(SCOPE / 'qa/baseline-standard-runtime.json', 380)
    old_optin, before_optin = snapshot(SCOPE / 'qa/baseline-optin-runtime.json', 381)
    standard, now = snapshot(args.standard, 380)
    optin, now_optin = snapshot(args.optin, 381)
    assert len(before) == 534 and len(before_optin) == 541
    assert before == {(r['uid'], r['id']) for r in prior['existingRuntimeOptions']}
    assert before_optin == {(r['uid'], r['id']) for r in prior['optInRuntimeOptions']}
    assert before <= now and before_optin <= now_optin
    assert now - before == now_optin - before_optin == approved
    for earlier, current in ((old_standard, standard), (old_optin, optin)):
        current_variants = {(r['uid'], r['id']): r for r in current['variants']}
        assert all(row == current_variants[(row['uid'], row['id'])] for row in earlier['variants'])
        current_profiles = {r['uid']: r for r in current['rows']}
        assert set(current_profiles) == {r['uid'] for r in earlier['rows']}
        for row in earlier['rows']:
            live = current_profiles[row['uid']]
            assert all(live.get(key) == row.get(key) for key in ('name', 'ep', 'baseDisplayHeight'))
            original = [r for r in row['options'] if r['id'] == 'original']
            assert original == [r for r in live['options'] if r['id'] == 'original']
    assert standard['observedAtUTC'] > old_standard['observedAtUTC']
    assert optin['observedAtUTC'] > old_optin['observedAtUTC']
    for live in (standard, optin):
        registry = live['bbRegistry']
        assert registry['approved'] == registry['accepted'] == len(approved)
        assert not registry['pending'] and not registry['blockedReasons']
        assert registry['independentReportSHA256'] == sha(SCOPE / 'qa/art-review.json')
    runtime = read(args.runtime_evidence)
    final = read(args.final_verification)
    assert runtime['status'] == 'PASS' and final['status'] == 'PASS'
    final_projection = copy.deepcopy(final)
    for suite in final_projection.get('tests', {}).get('nativeSuites', []):
        log = suite.get('log')
        if isinstance(log, str) and Path(log).is_absolute():
            suite['workingLogBasename'] = Path(suite.pop('log')).name
            suite['workingLogPathExported'] = False
    ui = read(args.ui_evidence)
    assert ui['schema'] == 'cqc.bb-nextgen-live-ui/1'
    assert ui['artReviewSHA256'] == sha(SCOPE / 'qa/art-review.json')
    assert ui.get('status') == 'PASS' or ui.get('allPass') is True
    assert len(ui['cases']) == 4 and all(case['status'] == 'PASS' for case in ui['cases'])
    assert sum(len(case['wardrobeSelections']) for case in ui['cases']) == 48
    assert all(not case.get('errors') and not case.get('badResponses') for case in ui['cases'])
    preservation = read(SCOPE / 'qa/native-byte-preservation.json')
    assert preservation['allPass'] is True and preservation['reviewSHA256'] == sha(SCOPE / 'qa/art-review.json')
    assert preservation['publicNewAssetCount'] == 2 * len(approved) and preservation['originalSheetCount'] == 16
    independent = read(SCOPE / 'qa/final-independent-qa.json')
    assert independent['status'] == 'PASS' and independent['allPass'] is True
    assert independent['approvedStaticPairs'] == len(approved) and independent['newNativePNGs'] == 2 * len(approved)
    assert independent['wardrobeSelections'] == 48 and independent['realKeyboardCombats'] == 4
    for proof in independent['proofs'] + independent['screenshots']:
        assert sha(REPO / proof['file']) == proof['sha256'], proof['file']
    teams_path = SCOPE / 'qa-modes/receipt.json'
    teams = read(teams_path)
    assert teams['status'] == 'PASS' and teams['primaryAllPass'] is True
    assert not teams['errors'] and not teams['badResponses']
    for source, digest in teams['sourceHashes'].items():
        assert sha(REPO / source) == digest
    for filename, digest in teams['evidence'].items():
        assert sha(teams_path.parent / filename) == digest
    assert runtime['artReview']['sha256'] == sha(SCOPE / 'qa/art-review.json')
    assert runtime['artReview']['approved'] == len(approved)
    assert runtime['nativeFiles']['count'] == 2 * len(approved)
    runtime_native = {(r['uid'], r['direction']): r for r in runtime['nativeFiles']['assets']}
    assert len(runtime_native) == 2 * len(approved)
    for case in ui['cases']:
        assert case['combat']['status'] == 'PASS' and case['combat']['realKeyboardInput'] is True
        assert case['combat']['manuallyInjectedPositions'] is False
        for picked in case['wardrobeSelections']:
            expected = runtime_native[(picked['uid'], picked['direction'])]
            assert picked['status'] == 'PASS' and picked['selected'] == 'mgs4-nextgen'
            assert picked['nativeSHA256'] == expected['sha256']
            assert picked['sourceRect'] == expected['rect']
            assert picked['previewBeforeEquip'] is True and picked['realEquipButton'] is True
            for axis in ('standingHeight', 'floor', 'bodyX', 'staturePixels'):
                assert abs(picked['alignment']['original'][axis] - picked['alignment']['nextgen'][axis]) < 1e-7
    assert runtime['readinessEvidence']['actualBrowserPNGDecodingClaimed'] is False
    assert runtime['nodeTests']['passed'] == runtime['nodeTests']['total'] and runtime['nodeTests']['skipped'] == 0
    assert sha(REPO / runtime['nodeTests']['report']) == runtime['nodeTests']['reportSHA256']
    for flag in ('explicitAndRememberedVersusEntryChoices', 'chroniclesExistingUIDStoryAndRememberedChoice',
                 'twoVersusReserveSlotsPreserveTheirUIDChoices', 'replayRecorderAndReaderPreserveReserveCostumes',
                 'partialReplayReserveMetadataUsesOriginalForMissingSlots', 'realRematchHandlerPreparesAndStartsFrozenReserveChoices'):
        assert runtime['modeEvidence'][flag] is True
    for source, digest in runtime['sourceHashes'].items():
        assert sha(REPO / source) == digest, 'Runtime source changed after evidence: ' + source
    evidence_paths = [SCOPE / 'input/selection.json', SCOPE / 'qa/art-review.json',
                      SCOPE / 'qa/original-inventory.json', SCOPE / 'admission/approved-options.json',
                      args.ui_evidence, SCOPE / 'qa/native-byte-preservation.json',
                      SCOPE / 'qa/final-independent-qa.json',
                      teams_path,
                      SCOPE / 'admission/reviewed-bindings.json', SCOPE / 'admission/mode-routing.md',
                      args.runtime_evidence, args.final_verification,
                      SCOPE / 'qa/baseline-standard-runtime.json', SCOPE / 'qa/baseline-optin-runtime.json',
                      args.standard, args.optin, REPO / 'public/cqc/src/cqc-bb-nextgen-costumes-20261210.js']
    evidence_paths.append(REPO / runtime['nodeTests']['report'])
    evidence_paths.extend(REPO / proof['file'] for proof in independent['proofs'] + independent['screenshots'])
    evidence_paths.extend(teams_path.parent / filename for filename in teams['evidence'])
    evidence_paths = list(dict.fromkeys(path.resolve() for path in evidence_paths))
    proofs = [file_proof(p, 'review/runtime/source evidence') for p in evidence_paths]
    for earlier_attempt in sorted((SCOPE / 'qa').glob('live-ui-attempt-*.json')):
        proofs.append(file_proof(earlier_attempt, 'earlier incomplete UI attempt retained; the separate final live UI report supplies the delivery verdict'))
    images, rows, coverage = [], [], []
    for selected in selection:
        uid = selected['uid']
        signed = by_uid[uid]
        row = {'uid': uid, 'name': selected['name'], 'group': selected['group'],
               'game': selected['game'], 'incarnation': selected['incarnation'],
               'runtimeCostumeId': selected['costumeId'], 'family': 'nextgen',
               'kind': 'style-reinterpretation', 'label': 'Nouvelle génération',
               'status': signed['status'], 'verdict': signed['verdict'], 'reason': signed['reason'], 'displayHeight': selected['displayHeight'],
               'newIdentity': False, 'newOfficialAlternateOutfit': False, 'oldOriginalRecertified': False,
               'originalStyleEvidenceStillProvisional': True,
               'nextgenRequestCoveredByNewOption': signed['status'] == 'approved',
               'missingNativeArtRequestDelta': 0,
               'staticOnly': True, 'approvedViews': 0, 'nativeUHD': False, 'absolute1to1Certified': False,
               'generationTool': 'image_gen', 'backendModelVersion': None,
               'backendModelQualification': 'Exact backend model version not disclosed by native tool; no version inferred.',
               'sources': signed.get('references', signed.get('sources', [])), 'limits': signed.get('limits', []),
               'producerGenerationEvidence': signed.get('producerGenerationEvidence')}
        row['referenceURLsNotRecorded'] = [source['file'] for source in row['sources'] if not source.get('url')]
        if row['producerGenerationEvidence']:
            event_proof = row['producerGenerationEvidence']
            assert sha(native_path(event_proof['file'])) == event_proof['sha256']
        if signed['status'] == 'approved':
            option = admitted[(uid, selected['costumeId'])]
            assert signed['verdict'] == 'approved_closest_supported_static_pair'
            assert all(signed[flag] is True for flag in ('geometryValidated', 'nativePixelBytesUnchanged', 'rightPhysicallyViewed', 'leftPhysicallyViewed'))
            assert signed['absolute1to1Certified'] is False
            assert option['family'] == 'nextgen' and option['provenance']['kind'] == 'style-reinterpretation'
            assert option['sprite']['coverage'] == 'static-pose'
            assert option['sprite']['displayHeight'] == signed['displayHeight'] == selected['displayHeight']
            assert option['sprite']['review']['independentReportSHA256'] == sha(SCOPE / 'qa/art-review.json')
            assert option['sprite']['review']['signedPairProjectionSHA256'] == signed['signedPairProjectionSHA256']
            for side, action in [('right', 'actions'), ('left', 'oppositeActions')]:
                frame = option['sprite'][action]['idle']['frames'][0]
                candidate = native_path(signed[side + 'File'])
                public = native_path(frame['file'])
                proof = file_proof(public, 'new independently authored static direction')
                assert proof['sha256'] == sha(candidate) == signed[side + 'SHA256'] == frame['sha256']
                assert proof['nativeDimensions'] == signed['geometry'][side]['nativeDimensions']
                assert frame['rect'] == signed['geometry'][side]['rect']
                assert frame['pivot'] == signed['geometry'][side]['pivot']
                assert frame['previewDatumX'] == signed['geometry'][side]['previewDatumX']
                signed_bounds = signed['geometry'][side]['previewStatureBounds']
                assert all(frame['previewStatureBounds'][key] == value for key, value in signed_bounds.items())
                signed_body = signed['geometry'][side]['bodyBounds']
                assert frame['previewStatureBounds']['left'] == signed_body[0]
                assert frame['previewStatureBounds']['right'] == signed_body[0] + signed_body[2]
                assert option['sprite']['sourceFrameHeights'][frame['file']] == signed['geometry'][side]['bodyHeight']
                runtime_view = runtime_native[(uid, side)]
                assert runtime_view['sha256'] == proof['sha256']
                assert runtime_view['file'] == proof['file']
                assert runtime_view['nativeDimensions'] == proof['nativeDimensions']
                assert runtime_view['rect'] == frame['rect']
                assert max(proof['nativeDimensions']) < 3840
                image = {'uid': uid, 'costumeId': selected['costumeId'], 'side': side, **proof,
                         'candidateFile': rel(candidate), 'candidateSHA256': sha(candidate),
                         'rect': frame['rect'], 'pivot': frame['pivot'],
                         'previewDatumX': frame['previewDatumX'], 'previewStatureBounds': frame['previewStatureBounds'],
                         'signedPreviewStatureBounds': signed_bounds,
                         'boundsNormalization': 'Runtime left/right bounds completed from signed bodyBounds; signed top/bottom and source pixels unchanged.',
                         'bodyHeight': signed['geometry'][side]['bodyHeight'], 'displayHeight': selected['displayHeight'],
                         'nativePixelsUnchanged': True, 'nativeUHD': False, 'staticOnly': True}
                images.append(image)
                row[side + 'File'] = proof['file']
                row[side + 'SHA256'] = proof['sha256']
                row[side + 'NativeDimensions'] = proof['nativeDimensions']
            assert row['rightSHA256'] != row['leftSHA256']
            row['approvedViews'] = 2
            row['signedPairProjectionSHA256'] = signed['signedPairProjectionSHA256']
        for source in row['sources']:
            assert not source.get('url') or source['url'].startswith('https://')
            assert sha(native_path(source['file'])) == source['sha256']
        historical = [r for r in prior['originalCells'] if r['uid'] == uid and r['family'] == 'nextgen']
        assert len(historical) == 1 and historical[0]['lot4State'] == 'provisional_original_style_requires_visual_audit'
        coverage.append({'uid': uid, 'family': 'nextgen', 'priorOriginalEvidenceState': historical[0]['lot4State'],
                         'priorOriginalEvidenceRemainsProvisional': True, 'oldOriginalAlreadyPlayable': True,
                         'newExplicitOption': selected['costumeId'] if signed['status'] == 'approved' else None,
                         'newOptionCoversNextgenRequest': signed['status'] == 'approved',
                         'absolute1to1Certified': False})
        rows.append(row)
    assert len(images) == 2 * len(approved)
    assert len({image['sha256'] for image in images}) == len(images)
    # Preserve original pixel files separately from the new independently approved option.
    originals = read(SCOPE / 'qa/original-inventory.json')
    for original in originals['originalRows']:
        for value in original['directions'].values():
            assert sha(native_path(value['file'])) == value['sha256']
    generation = []
    for group in ('octopus', 'raven', 'wolf', 'mantis'):
        directory = SCOPE / group
        handoff = next((directory / name for name in ('handoff.json', 'HANDOFF.json') if (directory / name).exists()), None)
        assert handoff is not None, 'Missing final producer handoff: ' + group
        ledger_paths = set()
        if handoff.exists():
            handoff_data = read(handoff)
            declared_summary = {key: handoff_data[key] for key in (
                'generationCalls', 'generationRefusals', 'generationRejectedNativeCandidates',
                'nativePNG', 'nativePoseCount', 'nativeAttemptCount', 'selectedPNGCount') if key in handoff_data}
            generation.append({'group': group, 'handoff': file_proof(handoff, 'producer handoff'),
                               'generationSummary': portable(handoff_data.get('generationSummary', handoff_data.get('counts', declared_summary))),
                               'refusalsDeclared': portable(handoff_data.get('refusals', [])),
                               'nativeAttemptCountDeclared': handoff_data.get('nativeAttemptCount'),
                               'selectedPNGCountDeclared': handoff_data.get('selectedPNGCount')})
            proofs.append(file_proof(handoff, 'producer handoff'))
            for field in ('generationLedger', 'ledger', 'referenceLedger'):
                value = handoff_data.get(field)
                if isinstance(value, str) and (REPO / value).is_file():
                    ledger_paths.add(REPO / value)
        for name in ('ledger.json', 'calls.json', 'GENERATION_LEDGER.json', 'references.json', 'references/index.json'):
            path = directory / name
            if path.is_file():
                ledger_paths.add(path)
        for path in sorted(ledger_paths):
            proof = file_proof(path, 'generation ledger or source index')
            proofs.append(proof)
            payload = [json.loads(line) for line in path.read_text().splitlines() if line.strip()] if path.suffix == '.jsonl' else read(path)
            events = payload if isinstance(payload, list) else payload.get('attempts', payload.get('calls', []))
            if not events and isinstance(payload, dict) and isinstance(payload.get('generationCalls'), list):
                events = payload['generationCalls']
            normalized = []
            for event in events:
                if not isinstance(event, dict):
                    continue
                error = event.get('error') or {}
                normalized.append(portable({
                    'id': event.get('id', event.get('requestId', event.get('name'))), 'uid': event.get('uid'),
                    'direction': event.get('direction'), 'status': event.get('status', event.get('selectionStatus', event.get('toolCallOutcome', event.get('resultStatus')))),
                    'refused': event.get('refusal') is True or event.get('refused') is True or 'refused' in str(event.get('status', '')).lower() or error.get('code') == 'moderation_blocked',
                    'providerRequestId': error.get('requestId'), 'errorCode': error.get('code'),
                    'candidateFile': event.get('candidateFile', event.get('file')),
                    'candidateSHA256': event.get('sha256', event.get('candidateSHA256')), 'nativeDimensions': event.get('nativeDimensions'),
                    'tool': 'image_gen', 'backendModelVersion': event.get('model') or 'not disclosed',
                    'retryOf': event.get('retryOf'), 'correctionOf': event.get('correctionOf')}))
            if normalized:
                generation[-1].setdefault('ledgers', []).append({'file': proof['file'], 'sha256': proof['sha256'], 'events': normalized})
    data = copy.deepcopy(prior)
    data['schema'] = 'cqc.bb-nextgen-reconciliation/1'
    data['status'] = 'final_frozen'
    data['priorFrozenSummary'] = copy.deepcopy(prior['summary'])
    data['priorFreeze'] = frozen
    data['summary'].update({
        'runtimePairsObserved': len(now), 'optInRuntimePairsObserved': len(now_optin),
        'runtimeSnapshotObservedAtUTC': standard['observedAtUTC'],
        'bbRuntimePairsBaseline': len(before), 'bbOptInRuntimePairsBaseline': len(before_optin),
        'bbRequestedStyles': 8, 'bbApprovedStyles': len(approved), 'bbNewRuntimeOptions': len(approved),
        'bbNewCharacters': 0, 'bbNewOfficialAlternateOutfits': 0, 'bbNativePNGViews': len(images),
        'bbCoreArmoredUIDs': len(runtime['modeEvidence']['coreAdmittedArmoredUIDs']),
        'bbVersusUIDs': len(runtime['modeEvidence']['versusAdmittedUIDs']), 'bbNewCoreProfiles': 0,
        'bbTargetedRuntimeTestsPassed': runtime['nodeTests']['passed'], 'bbLiveWardrobeSelections': 48,
        'bbLiveCombats': len(ui['cases']),
        'bbPrimaryTeamBrowserChecks': teams['primaryBrowserChecks'],
        'bbAuxiliaryTeamBrowserChecks': teams['auxiliaryFreshContextChecks'],
        'bbNativeCanvasDimensions': [list(value) for value in sorted({tuple(image['nativeDimensions']) for image in images})],
        'bbCorePortraitHUDLimit': 'Inherited full-canvas scaling leaves HUD text small; improved mobile legibility is not certified.',
        'pwCanonicalAdmissionsPreserved': 17, 'originalStyleEvidenceProvisional': 97,
        'nextgenRequestsCoveredByNewOption': len(approved), 'missingNativeArtRequestsUnchanged': 2179,
        'oldOriginalEvidenceRecertified': 0, 'bbNativeUHD': False, 'bbAbsolute1to1Certified': False})
    data['existingRuntimeOptions'] = portable(standard['variants'])
    data['optInRuntimeOptions'] = portable(optin['variants'])
    data['runtimeSnapshotSHA256'] = sha(args.standard)
    data['optInRuntimeSnapshotSHA256'] = sha(args.optin)
    data['bbNextgen'] = {'decisions': portable(rows), 'coverageOverlay': coverage, 'nativeImages': images,
                         'sourceEvidence': proofs, 'producerGenerationEvidence': generation,
                         'runtimeEvidence': portable(runtime), 'finalVerification': portable(final_projection),
                         'liveUIEvidence': portable(ui),
                         'finalIndependentQA': portable(independent),
                         'browserTeamEvidence': portable(teams),
                         'nativeBytePreservation': file_proof(SCOPE / 'qa/native-byte-preservation.json', 'physical native generation/candidate/public and Original byte comparison'),
                         'artReviewSHA256': sha(SCOPE / 'qa/art-review.json'),
                         'generationTool': 'image_gen', 'backendModelVersion': 'not disclosed by native tool; no model version inferred',
                         'scope': 'New static presentations of eight already playable MGS4 PS3 identities; not canonical outfit admissions.',
                         'modeRouting': {'twoVersusTwoReserves': 'valid remembered choice per reserve UID and team side; invalid or absent choice uses Original',
                                         'replays': 'reserveCostumes freezes reserve appearance; older recordings without that field explicitly use Original',
                                         'replayBrowserScope': 'Actual browser recording and rematch observed; browser replay playback was not executed. Recorder and reader functions were exercised separately by Node integration.'},
                         'limits': ['Two newly authored static directions per approved option; no new attack, locomotion or destruction animations.',
                                    'Native image dimensions are recorded per PNG; no upscaling is reported as native UHD or 4K.',
                                    'Closest supported MGS4 PS3 appearance from cited sources; absolute 1:1 fidelity is not certified.',
                                    'The previous Original sprites and their provisional style assertions are retained, not recertified.',
                                    'The four Beauty archive UIDs remain Versus identities; this pass adds no Core character.',
                                    'Runtime tests and source art approvals have separate evidence and scope.'] + portable(independent['limits']) + portable(teams['limitations'])}
    assert data['originalCells'] == prior['originalCells']
    assert data['archivedPoseEntries'] == prior['archivedPoseEntries']
    assert len(data['newAdmissions']) == 17
    assert data['summary']['originalRuntimeRequestsWithoutCurrentCoverageConfirmation'] == 2179
    assert data['summary']['provisionalOriginalStyleCellsRetained'] == 97
    data = portable(data)
    write_json(HERE / 'reconciliation.json', data)
    csv_write(HERE / 'bb-review.csv', rows)
    csv_write(HERE / 'native-images.csv', images)
    with (PRIOR / 'reconciliation.csv').open(encoding='utf-8-sig', newline='') as handle:
        prior_csv = list(csv.DictReader(handle))
    cumulative = prior_csv + [{'rowType': 'bb-nextgen-style', **row} for row in rows]
    csv_write(HERE / 'reconciliation.csv', cumulative)
    current_summary = {k: v for k, v in data['summary'].items() if k.startswith('bb') or k in (
        'pwCanonicalAdmissionsPreserved', 'originalStyleEvidenceProvisional', 'nextgenRequestsCoveredByNewOption',
        'missingNativeArtRequestsUnchanged', 'oldOriginalEvidenceRecertified', 'runtimePairsObserved',
        'optInRuntimePairsObserved', 'runtimeProfilesObserved', 'optInRuntimeProfilesObserved')}
    sheets = {'BB bilan actuel': [['metric', 'value']] + list(map(list, current_summary.items())),
              'BB huit décisions': table(rows), 'BB PNG natifs': table(images), 'BB preuves': table(proofs),
              'BB options actuelles': table(data['existingRuntimeOptions'])}
    book_readback = append_book(sheets)
    write_json(HERE / 'readback.json', {'schema': 'cqc.bb-nextgen-tracking-readback/1', 'status': 'PASS',
               'observedAtUTC': datetime.now(timezone.utc).isoformat(), 'book': BOOK, **book_readback,
               'previousTrackingUnchanged': True, 'priorFreeze': frozen,
               'oldStandardPairsRetained': len(before), 'oldOptInPairsRetained': len(before_optin),
               'standardPairsAdded': len(now - before), 'optInPairsAdded': len(now_optin - before_optin),
               'nativePNGCount': len(images), 'everyNativeSHAAndDimensionReadback': True,
               'originalSheetsPreservedBySHA': 16,
               'sourceEvidence': proofs, 'generatorSHA256': sha(__file__),
               'outputSHA256': {name: sha(HERE / name) for name in ('reconciliation.json', 'reconciliation.csv', 'bb-review.csv', 'native-images.csv', BOOK)}})
    readme = f'''Le suivi BB est gelé après revue indépendante et vérification fraîche du registre, observé le {standard['observedAtUTC']} en standard et le {optin['observedAtUTC']} avec Parallaxe. {len(approved)} nouvelles options « Nouvelle génération » couvrent huit identités MGS4 déjà présentes : quatre Beast armurées et quatre Beauty humaines. Il s’agit de présentations peintes de la même apparence MGS4 PS3, et non de nouveaux personnages ou de tenues officielles supplémentaires.

Le registre passe de 534 à {len(now)} options standard et de 541 à {len(now_optin)} avec Parallaxe ; les 380 et 381 profils respectifs restent inchangés. Tous les anciens couples UID/costume et les octets Original sélectionnés sont conservés. Les quatre Beauty gardent leurs UID Versus et ne sont pas ajoutées au roster Core.

Le [classeur](CQC_SUIVI_BB_NEXTGEN_20261210.xlsx) conserve exactement les quinze XML de feuilles du gel PW, y compris cellules, styles et volets figés. Cinq feuilles BB présentent l’état actuel ; les anciennes feuilles Bilan et Options runtime demeurent les observations du gel PW. Le fichier PW d’origine et les dix fichiers de son suivi sont inchangés et leurs SHA sont contrôlés. Les 17 admissions canoniques PW restent distinctes de ces {len(approved)} options de style.

Les 3 369 archives, 3 048 cellules de familles et 97 preuves Original provisoires restent historiquement intactes. `originalStyleEvidenceProvisional` vaut 97 ; `nextgenRequestsCoveredByNewOption` vaut {len(approved)}. Ces nouvelles couvertures proviennent des cellules provisoires : les 2 179 demandes sans couverture native confirmée ne diminuent pas. Aucun ancien Original ni cadre droit P50 n’est présenté comme nouvellement jouable ou recertifié.

Le [JSON cumulatif](reconciliation.json), le [CSV cumulatif](reconciliation.csv), les [huit décisions](bb-review.csv), les [vues natives](native-images.csv) et le [contrôle de relecture](readback.json) rapprochent sources en jeu, décisions signées, SHA, dimensions, pivots et appuis réels. Les ledgers producteurs gardent les essais refusés et remplacés ; une relance réussie ne supprime pas leur historique. L’outil natif ne divulgue pas la version exacte du modèle et aucune n’est supposée.

Les réserves 2v2 suivent leur choix mémorisé valide par UID et côté ; sinon elles utilisent Original. Les replays figent `reserveCostumes` ; les anciens enregistrements sans ce champ utilisent explicitement Original. L’enregistrement et la revanche ont été observés dans le navigateur ; les fonctions de lecture des replays ont été exercées séparément par les tests Node. Ces preuves de raccord ne créent pas de nouveau sélecteur dans chaque parcours.

Les {runtime['nodeTests']['passed']} tests ciblés de raccord sont réussis. La preuve navigateur est séparée : 48 sélections réelles de Vestiaire et quatre combats, dans Core et Versus sur ordinateur et mobile, avec les cadres natifs et les axes corporels contrôlés. Les premières tentatives incomplètes de l’instrumentation restent archivées ; le rapport final fournit le verdict de livraison.

La disposition héritée de Core réduit son canvas complet en mode portrait et conserve un texte HUD petit. Cette passe préserve son apparence et ne certifie pas une meilleure lisibilité mobile de cette interface.

Les {len(images)} PNG apportent une seule pose statique dans chaque sens pour chaque option admise. Ils restent à leur définition native exacte, sans certification UHD/4K ni fidélité absolue 1:1. Les limites précises de source et d’apparence sont attachées aux verdicts indépendants. Les tests/builds et leurs SHA restent distincts des avis artistiques. L’ensemble des contenus manquants du projet n’est pas déclaré terminé.
'''
    (HERE / 'README.md').write_text(readme)
    receipt = read(HERE / 'readback.json')
    receipt['outputSHA256'].update({name: sha(HERE / name) for name in
        ('README.md', 'build_tracking.py', 'audit_tracking.py', 'prior-freeze-sha256.json')})
    write_json(HERE / 'readback.json', receipt)
    check_prior()
    print(json.dumps({'status': 'PASS', 'approved': len(approved), 'standard': len(now), 'optIn': len(now_optin), 'nativeViews': len(images), 'sheets': len(book_readback['sheets'])}))


if __name__ == '__main__':
    main()
