"""Append a reviewed cyborg batch to the frozen workbook without rewriting old sheets."""
from pathlib import Path
from datetime import datetime, timezone
import copy, csv, hashlib, json, zipfile
import xml.etree.ElementTree as ET

HERE = Path(__file__).resolve().parent
SCOPE = HERE.parent
REPO = HERE.parents[4]
PRIOR = SCOPE.parent / 'bb-nextgen' / 'tracking'
BOOK = HERE / 'CQC_SUIVI_CYBORG20_20261210.xlsx'
NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
PKG = 'http://schemas.openxmlformats.org/package/2006/relationships'
TYPES = 'http://schemas.openxmlformats.org/package/2006/content-types'
ET.register_namespace('', NS)
ET.register_namespace('r', REL)

def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def read(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))

def write(path, data):
    Path(path).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

def rel(path):
    return str(Path(path).relative_to(REPO))

def as_text(value):
    if isinstance(value, (dict, list)):
        return json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    return '' if value is None else str(value)

def table(rows):
    keys = list(dict.fromkeys(key for row in rows for key in row))
    return [keys] + [[as_text(row.get(key)) for key in keys] for row in rows]

def column(number):
    out = ''
    while number:
        number, digit = divmod(number - 1, 26)
        out = chr(65 + digit) + out
    return out

def worksheet(rows):
    sheet = ET.Element(f'{{{NS}}}worksheet')
    data = ET.SubElement(sheet, f'{{{NS}}}sheetData')
    for index, values in enumerate(rows, 1):
        row = ET.SubElement(data, f'{{{NS}}}row', r=str(index))
        for number, value in enumerate(values, 1):
            cell = ET.SubElement(row, f'{{{NS}}}c', r=f'{column(number)}{index}', t='inlineStr')
            text = ET.SubElement(ET.SubElement(cell, f'{{{NS}}}is'), f'{{{NS}}}t')
            text.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
            text.text = as_text(value)
    return ET.tostring(sheet, encoding='utf-8', xml_declaration=True)

def append_workbook(sheets):
    source = PRIOR / 'CQC_SUIVI_BB_NEXTGEN_20261210.xlsx'
    assert sha(source) == 'e2a750c24982c43bca39a14f90164c5887b7019385742442943b7a9973452e6e'
    with zipfile.ZipFile(source) as archive:
        original = {name: archive.read(name) for name in archive.namelist()}
    files = dict(original)
    book = ET.fromstring(files['xl/workbook.xml'])
    links = ET.fromstring(files['xl/_rels/workbook.xml.rels'])
    types = ET.fromstring(files['[Content_Types].xml'])
    old_sheets = book.find(f'{{{NS}}}sheets')
    assert len(old_sheets) == 20
    used_ids = {node.attrib['Id'] for node in links}
    sheet_id = max(int(node.attrib['sheetId']) for node in old_sheets)
    old_xml = {name: sha_bytes for name, body in original.items()
               if name.startswith('xl/worksheets/') and name.endswith('.xml')
               for sha_bytes in [hashlib.sha256(body).hexdigest()]}
    assert len(old_xml) == 20
    for index, (name, rows) in enumerate(sheets.items(), 21):
        sheet_id += 1
        identifier = f'rIdCyborg{index}'
        assert identifier not in used_ids
        target = f'worksheets/sheet{index}.xml'
        assert 'xl/' + target not in files
        ET.SubElement(old_sheets, f'{{{NS}}}sheet', name=name, sheetId=str(sheet_id), **{f'{{{REL}}}id': identifier})
        ET.SubElement(links, f'{{{PKG}}}Relationship', Id=identifier, Type=REL + '/worksheet', Target=target)
        ET.SubElement(types, f'{{{TYPES}}}Override', PartName='/xl/' + target,
                      ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml')
        files['xl/' + target] = worksheet(rows)
    views = book.find(f'{{{NS}}}bookViews')
    assert views is not None and len(views)
    views[0].set('activeTab', '20')
    views[0].set('firstSheet', '20')
    files['xl/workbook.xml'] = ET.tostring(book, encoding='utf-8', xml_declaration=True)
    files['xl/_rels/workbook.xml.rels'] = ET.tostring(links, encoding='utf-8', xml_declaration=True)
    files['[Content_Types].xml'] = ET.tostring(types, encoding='utf-8', xml_declaration=True)
    with zipfile.ZipFile(BOOK, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        for name, body in files.items():
            archive.writestr(name, body)
    with zipfile.ZipFile(BOOK) as archive:
        for name, digest in old_xml.items():
            assert hashlib.sha256(archive.read(name)).hexdigest() == digest
        final_book = ET.fromstring(archive.read('xl/workbook.xml'))
        assert len(final_book.find(f'{{{NS}}}sheets')) == 25
    return {'oldSheetXMLPreservedExactly': 20, 'sheets': 25, 'activeTab': 20,
            'sourceSHA256': sha(source), 'workbookSHA256': sha(BOOK), 'preservedSheetSHA256': old_xml}

def main():
    prior = read(PRIOR / 'reconciliation.json')
    assert sha(PRIOR / 'reconciliation.json') == '906adb51a27c3769a2f77dc7a08081b1e427778421d2be0fa4fca9ea58622efd'
    selection = read(SCOPE / 'input/selection.json')
    review = read(SCOPE / 'qa/art-review.json')
    bindings = read(SCOPE / 'admission/reviewed-bindings.json')
    checks = read(SCOPE / 'recovery/checks.json')
    assert checks['status'] == 'PASS'
    assert len(selection['rows']) == 20
    decisions = review['costumes']
    assert len(decisions) == 20 and len({r['uid'] for r in decisions}) == 20
    planned = {r['uid']: r for r in selection['rows']}
    assert {r['uid'] for r in decisions} == set(planned)
    approved = {r['uid'] for r in decisions if r['status'] == 'approved'}
    assert len(approved) == bindings['approved']
    assert bindings['reviewSHA256'] == sha(SCOPE / 'qa/art-review.json')
    policy_path = SCOPE / 'qa/cyborg-policy-review.json'
    policy = read(policy_path)
    assert policy['schema'] == 'cqc.cyborg20-independent-policy-review/1'
    assert policy['artReviewSHA256'] == sha(SCOPE / 'qa/art-review.json')
    assert bindings['policyReviewFile'] == rel(policy_path)
    assert bindings['policyReviewSHA256'] == sha(policy_path)
    assert {(r['uid'], r['id']) for r in policy['rows']} == {(uid, 'cyborg') for uid in planned}
    assert {(r['uid'], r['id']) for r in bindings['costumes']} == {(uid, 'cyborg') for uid in approved}
    before = read(SCOPE / 'qa-browser/baseline-standard-runtime.json')
    before_opt = read(SCOPE / 'qa-browser/baseline-optin-runtime.json')
    after = read(SCOPE / 'qa-browser/final-standard-runtime.json')
    after_opt = read(SCOPE / 'qa-browser/final-optin-runtime.json')
    pairs = lambda snapshot: {(r['uid'], r['id']) for r in snapshot['variants']}
    expected = {(uid, 'cyborg') for uid in approved}
    assert len(pairs(before)) == 542 and len(pairs(before_opt)) == 549
    for previous, current, count in [(before, after, 380), (before_opt, after_opt, 381)]:
        assert previous['fighters'] == current['fighters'] == count
        assert pairs(previous) <= pairs(current)
        assert pairs(current) - pairs(previous) == expected
        assert current['cyborg20Registry']['accepted'] == len(approved)
        assert current['bbRegistry']['accepted'] == 8
        assert current['observedAtUTC'] > previous['observedAtUTC']
    images, rows = [], []
    baseline_cells = []
    data = copy.deepcopy(prior)
    for decision in decisions:
        uid = decision['uid']
        cell = next(r for r in data['originalCells'] if r['uid'] == uid and r['family'] == 'cyborg')
        baseline_cells.append(copy.deepcopy(cell))
        assert not any(r['uid'] == uid and r['id'] == 'cyborg' for r in prior['existingRuntimeOptions'])
        row = {'uid': uid, 'name': planned[uid]['name'], 'family': 'cyborg', 'costumeId': 'cyborg',
               'status': decision['status'], 'reason': decision['reason'], 'officialCostume': False,
               'newCharacter': False, 'oldOriginalRecertified': False,
               'historicalGuardPreserved': bool(cell['historicalGuardCount'])}
        if uid in approved:
            binding = next(r for r in bindings['costumes'] if r['uid'] == uid)
            assert binding['displayHeight'] == planned[uid]['displayHeight']
            for direction in ['right', 'left']:
                view = binding['directions'][direction]
                path = REPO / 'public/cqc' / view['file']
                assert sha(path) == view['sha256']
                raw = path.read_bytes()
                dimensions = [int.from_bytes(raw[16:20], 'big'), int.from_bytes(raw[20:24], 'big')]
                assert dimensions == view['nativeDimensions']
                images.append({'uid': uid, 'direction': direction, 'file': rel(path), 'sha256': sha(path),
                               'nativeDimensions': dimensions, 'rect': view['rect'], 'bodyHeight': view['bodyHeight'],
                               'displayHeight': binding['displayHeight']})
                row[direction + 'SHA256'] = sha(path)
            cell.update(reconciledStateBeforeCyborg20=cell['reconciledState'],
                        reconciledState='new_current_native_cyborg_pair_approved', newlyPlayable=True,
                        runtimeCostumeId='cyborg', newPairReview=rel(SCOPE / 'qa/art-review.json'),
                        oldArchiveSourceRecertified=False, originalEvidenceRecertified=False,
                        nativePairSHA256=[row['rightSHA256'], row['leftSHA256']])
        rows.append(row)
    unconfirmed_states = {'archived_right_pose_requires_review_and_authored_opposite_view',
                          'historical_generation_guard_requires_explicit_disposition',
                          'historical_original_composite_coverage_requires_current_confirmation'}
    unconfirmed = [r for r in data['originalCells'] if r['reconciledState'] in unconfirmed_states]
    assert len(unconfirmed) == 2179 - len(approved)
    assert data['archivedPoseEntries'] == prior['archivedPoseEntries']
    assert len(data['newAdmissions']) == 17
    summary = data['summary']
    summary.update(originalFamilyCellsNewlyCoveredAtCurrentFreeze=1 + len(approved),
                   originalRuntimeRequestsWithoutCurrentCoverageConfirmation=len(unconfirmed),
                   rightPoseSourceRecordedWithinThoseCells=sum(bool(r['archiveSourceSHA256']) for r in unconfirmed),
                   historicalGuardsWithinThoseCells=sum(r['historicalGuardCount'] for r in unconfirmed),
                   runtimePairsObserved=len(pairs(after)), optInRuntimePairsObserved=len(pairs(after_opt)),
                   runtimeSnapshotObservedAtUTC=after['observedAtUTC'], cyborg20Requested=20,
                   cyborg20Approved=len(approved), cyborg20Held=20 - len(approved), cyborg20NativeViews=len(images),
                   cyborg20NewCharacters=0, cyborg20NewOfficialCostumes=0,
                   cyborg20MissingNativeArtChanged=bool(approved), missingNativeArtRequestsBeforeCyborg20=2179,
                   missingNativeArtRequestsAfterCyborg20=len(unconfirmed), globalWorkComplete=False,
                   nativeUHDDelivered=False, absolute1to1Certified=False)
    assert summary['provisionalOriginalStyleCellsRetained'] == 97
    data['existingRuntimeOptions'] = after['variants']
    data['optInRuntimeOptions'] = after_opt['variants']
    data['runtimeSnapshotSHA256'] = sha(SCOPE / 'qa-browser/final-standard-runtime.json')
    data['optInRuntimeSnapshotSHA256'] = sha(SCOPE / 'qa-browser/final-optin-runtime.json')
    proof_paths = [SCOPE / p for p in ['input/selection.json', 'qa/art-review.json', 'qa/cyborg-policy-review.json',
                   'admission/reviewed-bindings.json', 'admission/runtime-evidence.json',
                   'qa-browser/baseline-standard-runtime.json', 'qa-browser/baseline-optin-runtime.json',
                   'qa-browser/final-standard-runtime.json', 'qa-browser/final-optin-runtime.json',
                   'qa-browser/live-ui-report.json', 'recovery/checks.json']]
    proofs = [{'file': rel(path), 'sha256': sha(path)} for path in proof_paths]
    data['cyborg20'] = {'baselineMain': selection['baselineMain'], 'baselineSummaryPreserved': prior['summary'], 'frozenAtUTC': datetime.now(timezone.utc).isoformat(),
                       'decisions': rows, 'nativeImages': images, 'baselineCellsPreserved': baseline_cells,
                       'proofs': proofs, 'concept': 'Invented personalized Revengeance-inspired cybernetic bodies; not official outfits.',
                       'historicalFearGuardRetained': True, 'newOriginalCertification': False,
                       'priorCumulativeJSON': {'file': rel(PRIOR / 'reconciliation.json'), 'sha256': sha(PRIOR / 'reconciliation.json')}}
    data['status'] = 'final_frozen'
    encoded = json.dumps(data, ensure_ascii=False)
    assert not any(token in encoded for token in ['/workspace/', '/tmp/', '/home/', 'file://']), 'Private path in cumulative tracking'
    write(HERE / 'reconciliation.json', data)
    with (PRIOR / 'reconciliation.csv').open(encoding='utf-8-sig', newline='') as handle:
        old_csv = list(csv.DictReader(handle))
    cumulative = old_csv + [{'rowType': 'cyborg20-original-family', **row} for row in rows]
    assert len(old_csv) == 6436
    for name, records in [('cyborg-review.csv', rows), ('native-images.csv', images), ('reconciliation.csv', cumulative)]:
        tab = table(records)
        with (HERE / name).open('w', encoding='utf-8-sig', newline='') as handle:
            csv.writer(handle, lineterminator='\n').writerows(tab)
    metrics = [{'metric': key, 'value': value} for key, value in summary.items()
               if key.startswith('cyborg20') or key in {'runtimePairsObserved', 'optInRuntimePairsObserved',
                  'missingNativeArtRequestsBeforeCyborg20', 'missingNativeArtRequestsAfterCyborg20',
                  'provisionalOriginalStyleCellsRetained', 'globalWorkComplete', 'nativeUHDDelivered'}]
    workbook = append_workbook({'Châssis bilan actuel': table(metrics), 'Châssis décisions': table(rows),
                               'Châssis PNG natifs': table(images), 'Châssis preuves': table(proofs),
                               'Châssis options actuelles': table(after['variants'])})
    receipt = {'schema': 'cqc.cyborg20-tracking-readback/1', 'status': 'PASS', **workbook,
               'before': 542, 'after': len(pairs(after)), 'optinBefore': 549, 'optinAfter': len(pairs(after_opt)),
               'approved': len(approved), 'nativePNGs': len(images), 'historicalArchiveEntriesPreserved': 3369, 'historicalCSVRowsPreserved': len(old_csv),
               'priorCanonicalPWAdmissionsPreserved': 17, 'originalStyleStillProvisional': 97,
               'missingNativeRequestsBefore': 2179, 'missingNativeRequestsAfter': len(unconfirmed),
               'reconciliationSHA256': sha(HERE / 'reconciliation.json')}
    write(HERE / 'readback.json', receipt)
    print(json.dumps({key: receipt[key] for key in ['status', 'sheets', 'approved', 'nativePNGs', 'after', 'optinAfter']}))

if __name__ == '__main__':
    main()
