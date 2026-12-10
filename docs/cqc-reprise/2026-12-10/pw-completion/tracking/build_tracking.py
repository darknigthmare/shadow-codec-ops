#!/usr/bin/env python3
"""Extend the frozen reconciliation with independently reviewed PW pairs."""
import argparse
import csv
import hashlib
import importlib.util
import json
import math
import re
import shutil
import sys
import tempfile
from datetime import datetime
from pathlib import Path

sys.dont_write_bytecode = True
REPO = next(p for p in Path(__file__).resolve().parents if (p / 'package.json').is_file() and (p / '.git').exists())
FROZEN = REPO / 'docs/cqc-reprise/2026-12-10/tracking'
SCOPE = REPO / 'docs/cqc-reprise/2026-12-10/pw-completion'
spec = importlib.util.spec_from_file_location('frozen_tracking', FROZEN / 'tools/build_tracking.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
UID = 'core__snake_pw'
HEX64 = re.compile(r'^[a-f0-9]{64}$')
LEGACY_P43 = 'pw-ut-n425g-white'


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def frozen_hashes():
    return {p.relative_to(FROZEN).as_posix(): digest(p) for p in FROZEN.rglob('*')
            if p.is_file() and '__pycache__' not in p.parts}


def finite_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def validate_geometry(geometry, label):
    """Check declared native calibration; the independent reviewer checks its pixels."""
    assert isinstance(geometry, dict), label
    rect = geometry['rect']
    pivot = geometry['pivot']
    bounds = geometry['previewStatureBounds']
    datum = geometry['sourceFootDatum']
    assert len(rect) == 4 and all(finite_number(v) for v in rect), label
    x, y, width, height = rect
    assert x >= 0 and y >= 0 and width > 0 and height > 0, label
    assert len(pivot) == 2 and all(finite_number(v) and 0 <= v <= 1 for v in pivot), label
    assert all(finite_number(bounds[k]) for k in ('left', 'top', 'right', 'bottom')), label
    assert 0 <= bounds['left'] < bounds['right'] <= width, label
    assert 0 <= bounds['top'] < bounds['bottom'] <= height, label
    assert finite_number(geometry['bodyHeight']) and geometry['bodyHeight'] > 0, label
    assert abs(geometry['bodyHeight'] - (bounds['bottom'] - bounds['top'])) < .001, label
    assert abs(geometry['previewDatumX'] - pivot[0] * width) < .001, label
    assert abs(bounds['bottom'] - pivot[1] * height) < .001, label
    assert abs(datum['x'] - (x + geometry['previewDatumX'])) < .001, label
    assert abs(datum['y'] - (y + bounds['bottom'])) < .001, label
    contacts = geometry['supportContacts']
    assert isinstance(contacts, list) and len(contacts) == 2, label
    native_width, native_height = geometry['nativeDimensions']
    assert x + width <= native_width and y + height <= native_height, label
    for contact in contacts:
        assert all(finite_number(contact[k]) for k in ('left', 'right', 'bottom', 'centerX')), label
        assert x <= contact['left'] <= contact['centerX'] <= contact['right'] <= x + width, label
        assert y <= contact['bottom'] <= y + height, label
        assert abs(contact['centerX'] - (contact['left'] + contact['right']) / 2) < .001, label
    assert abs(datum['x'] - sum(c['centerX'] for c in contacts) / 2) < .001, label
    assert abs(datum['y'] - max(c['bottom'] for c in contacts)) < .001, label


def validate_review(review, selection):
    rows = review['costumes']
    selected = {r['runtimeCostumeId']: r for r in selection}
    assert len(rows) == len(selected) == 26
    assert {r['runtimeCostumeId'] for r in rows} == set(selected)
    assert len({r['runtimeCostumeId'] for r in rows}) == len(rows)
    for row in rows:
        ident = row['runtimeCostumeId']
        expected = selected[ident]
        assert row['uid'] == expected['uid'] == UID
        assert row['historicalCostumeId'] == expected['costumeId']
        assert row['status'] in {'approved', 'hold', 'rejected'}, 'Pending is not a final review decision'
        assert isinstance(row.get('reason'), str) and row['reason'].strip()
        for side in ('right', 'left'):
            value = row.get(side + 'SHA256')
            assert value is None or HEX64.fullmatch(value), ident + ':' + side
        if row['status'] == 'approved':
            assert row.get('verdict') == 'accepted_closest', ident
            assert row.get('geometryValidated') is True, ident
            assert row.get('nativePixelBytesUnchanged') is True, ident
            assert row.get('rightPhysicallyViewed') is True and row.get('leftPhysicallyViewed') is True, ident
            assert isinstance(row['rightSHA256'], str) and isinstance(row['leftSHA256'], str), ident
            assert HEX64.fullmatch(row['rightSHA256']) and HEX64.fullmatch(row['leftSHA256']), ident
            for side in ('right', 'left'):
                validate_geometry(row['geometry'][side], ident + ':' + side)
    return rows, selected


def validate_runtime_sources(evidence, approved_rows):
    assert evidence['status'] == 'PASS'
    by_id = evidence['sourceHashesByCostume']
    if isinstance(by_id, list):
        by_id = {r['runtimeCostumeId']: r for r in by_id}
    for row in approved_rows:
        actual = by_id[row['runtimeCostumeId']]
        assert actual['rightSHA256'] == row['rightSHA256']
        assert actual['leftSHA256'] == row['leftSHA256']
        assert actual.get('rightFile') and actual.get('leftFile')
        assert actual.get('comparedToSignedGeometry') is True
        for side in ('right', 'left'):
            assert actual[side + 'Rect'] == row['geometry'][side]['rect']
            assert len(actual[side + 'Pivot']) == 2
            assert all(abs(a - b) < 1e-8 for a, b in zip(actual[side + 'Pivot'], row['geometry'][side]['pivot']))
            assert abs(actual[side + 'PreviewDatumX'] - row['geometry'][side]['previewDatumX']) < .001
            assert actual[side + 'PreviewStatureBounds'] == row['geometry'][side]['previewStatureBounds']
        fetched = set(actual['fetchedByteSHA256s'])
        assert {row['rightSHA256'], row['leftSHA256']} <= fetched
    return by_id


def portable_evidence(value):
    from urllib.parse import urlparse
    value = base.safe(value)
    if isinstance(value, dict):
        result = {}
        for key, item in value.items():
            if isinstance(item, str) and item.startswith(('http://127.0.0.1:', 'http://localhost:')):
                if key == 'origin':
                    result['originScope'] = 'local-source-test-server'
                else:
                    result['resourcePath' if key == 'url' else key] = urlparse(item).path
            else:
                result[key] = portable_evidence(item)
        return result
    if isinstance(value, list):
        return [portable_evidence(item) for item in value]
    return value


def validate_post_alias(post, post_path, initial_path, review_path, runtime_path, optin_path, observed_at):
    assert post['status'] == 'PASS'
    assert post['initialFrozenEvidenceUnchanged'] is True
    assert post['allElevenDirectionalProjectionsUnchanged'] is True
    parent = Path(post_path).resolve().parent
    assert (parent / post['initialProof']['file']).resolve() == Path(initial_path).resolve()
    assert (parent / post['initialProof']['artReviewFile']).resolve() == Path(review_path).resolve()
    assert post['initialProof']['sha256'] == digest(initial_path)
    assert post['initialProof']['artReviewSHA256'] == digest(review_path)
    final_qa = (parent / post['initialProof']['finalQAFile']).resolve()
    assert digest(final_qa) == post['initialProof']['finalQASHA256']
    registry = REPO / post['finalRegistry']['file']
    assert digest(registry) == post['finalRegistry']['sha256'] == post['finalRegistry']['browserFetched']['sha256']
    for key, path in [('standard', runtime_path), ('including-optional-parallaxe', optin_path)]:
        snapshot = base.read(path)
        proof = post['snapshots'][key]
        assert (parent / proof['file']).resolve() == Path(path).resolve()
        assert digest(path) == proof['sha256']
        assert snapshot['observedAtUTC'] == proof['observedAtUTC']
        assert snapshot['registrySHA256'] == post['finalRegistry']['sha256']
        assert snapshot['costumePairs'] == proof['costumePairs']
        assert proof['initialVariantSetUnchanged'] is True
    assert base.read(runtime_path)['observedAtUTC'] == observed_at
    initial = base.read(initial_path)['sourceHashesByCostume']
    assert set(post['sourceHashesByCostume']) == set(initial)
    for ident, projection in post['sourceHashesByCostume'].items():
        assert projection['unchanged'] is True
        for side in ('right', 'left'):
            record = projection[side]
            for key, suffix in [('file', 'File'), ('sha256', 'SHA256'), ('rect', 'Rect'), ('pivot', 'Pivot'),
                                ('previewDatumX', 'PreviewDatumX'), ('previewStatureBounds', 'PreviewStatureBounds')]:
                assert record[key] == initial[ident][side + suffix], ident + ':' + side + ':' + key
    return {'finalRegistryFile': post['finalRegistry']['file'], 'finalRegistrySHA256': post['finalRegistry']['sha256'],
            'initialRegistrySHA256Preserved': post['initialProof']['registrySHA256'],
            'standardObservedAtUTC': post['snapshots']['standard']['observedAtUTC'],
            'optInObservedAtUTC': post['snapshots']['including-optional-parallaxe']['observedAtUTC'],
            'sourceFramesAndBytesInitialEvidenceRetained': True,
            'allApprovedDirectionalProjectionsUnchangedAfterFix': True}


def tracking_readme(post_chain, rows, approved, previous, now, previous_optin, now_optin):
    return '\n\n'.join([
        f"Le suivi PW est gelé sur le registre corrigé après le contrôle des alias, observé le {post_chain['standardObservedAtUTC']} (standard) et le {post_chain['optInObservedAtUTC']} (route optionnelle). Le gel de raccordement précédent reste conservé et ses fichiers sont vérifiés inchangés.",
        f"Sur les 26 tenues candidates, {len(approved)} sont admises avec deux vues natives relues ; {sum(r['status'] == 'hold' for r in rows)} restent en réserve et {sum(r['status'] == 'rejected' for r in rows)} sont rejetées. Les réserves restent sans option de combat même lorsqu’un dessin existe. Le registre passe de {len(previous)} à {len(now)} options standard et de {len(previous_optin)} à {len(now_optin)} avec Parallaxe ; aucune ancienne option n’a été supprimée.",
        "Le [classeur](CQC_SUIVI_PW_20261210.xlsx) contient 15 onglets. Le [JSON](reconciliation.json), le [CSV cumulatif](reconciliation.csv) et la [revue PW](pw-review.csv) conservent les 3 048 cellules de familles, les 3 369 lignes historiques et les 26 décisions courantes. Les six admissions PW précédentes et les seules admissions approuvées de cette continuation sont rapprochées séparément des anciens cadres droits P50.",
        "La preuve initiale des 22 vues chargées, de leurs SHA, cadres, pivots et appuis reste intacte. L’addendum post-alias contrôle le nouveau registre et constate que les 11 projections droite/gauche n’ont pas changé ; il ne prétend pas refaire les 22 décodages. Les horodatages de capture sont distingués des dates d’annotation du rapport.",
        "Les reçus UI sont conservés séparément : le HUD de combat mobile, le véritable bouton Vestiaire en Versus, les huit équipements Auscam/Naked dans Core sur ordinateur et mobile, puis la correction ciblée du nom affiché. Les SHA de chaque étape restent attachés à leur propre reçu. Le dernier contrôle ne remplace ni la revue artistique ni les premiers décodages des 22 vues. Les sources courantes sont rapprochées de leurs derniers reçus dans `readback.json`.",
        f"L’option P43 `{LEGACY_P43}` est conservée. Son attribution à Snake plutôt qu’aux recrues MSF demande encore vérification ; ce doute n’est pas présenté comme une preuve contradictoire et ne change ni l’option ni ses pixels. Les réserves des nouvelles tenues restent liées à leurs raisons précises de motif ou d’attribution.",
        "Les images restent à leur définition native. Ce suivi n’affirme ni nouvelles animations, ni identité absolue pixel pour pixel avec les jeux d’origine, ni résolution UHD. Les reçus des autres contenus du raccordement, notamment VEILBREAK, restent des preuves historiques distinctes de cette continuation PW.",
    ]) + '\n'



def validate_hud_evidence(report):
    assert report['schema'] == 'cqc.mobile-combat-layout/1'
    assert report['status'] == 'PASS' and not report['errors']
    assert digest(REPO / 'public/cqc/modules/unified-versus-v055.html') == report['htmlSHA256']
    assert any(r['width'] < 600 and not r['teams'] for r in report['cases'])
    assert any(r['width'] < 600 and r['teams'] for r in report['cases'])
    assert any(r['width'] >= 1000 for r in report['cases'])
    def overlaps(a, b):
        return a['left'] < b['right'] and b['left'] < a['right'] and a['top'] < b['bottom'] and b['top'] < a['bottom']
    for case in report['cases']:
        assert case['status'] == 'PASS'
        for phase in ('before', 'afterMovement', 'afterResume'):
            view = case[phase]
            body = view['sprite']
            canvas = view['canvas']
            assert canvas['left'] <= body['left'] < body['right'] <= canvas['right']
            assert canvas['top'] <= body['top'] < body['bottom'] <= canvas['bottom']
            for layer in ('hud', 'touch', 'team'):
                if view[layer] is not None:
                    assert not overlaps(body, view[layer]), phase + ':' + layer


def validate_final_ui_evidence(reports, paths, post_alias):
    """Keep old UI observations intact and require a current pin for delivery."""
    required = {
        'public/cqc/src/cqc-pass19-native-wardrobe-ui.js',
        'public/cqc/src/cqc-pass19-native-wardrobe-binding.js',
        'public/cqc/modules/unified-versus-v055.html',
        post_alias['finalRegistry']['file'],
    }
    pins = {path: {'sha256': digest(REPO / path), 'evidence': []} for path in required}
    pins[post_alias['finalRegistry']['file']]['evidence'].append('post-alias-evidence')
    schemas = {report.get('schema') for report in reports}
    assert 'cqc.mobile-combat-layout/1' in schemas, 'Missing mobile HUD geometry proof'
    assert 'cqc.pw-completion-real-wardrobe-after-fix/1' in schemas, 'Missing real Versus wardrobe proof'
    assert 'cqc.pw-completion-core-post-wardrobe-fix/1' in schemas, 'Missing real Core wardrobe proof'
    assert 'cqc.core-wardrobe-name-after-label-fix/1' in schemas, 'Missing final Core name-label proof'
    core = next(report for report in reports if report.get('schema') == 'cqc.pw-completion-core-post-wardrobe-fix/1')
    assert core['frozenEvidenceAndSnapshotsUnchanged'] is True
    assert core['TLSExceptionUsed'] is False
    assert len(core['physicallyInspectedScreenshots']) == 4
    assert {case['width'] for case in core['cases']} == {390, 1440}
    for case in core['cases']:
        assert case['status'] == 'PASS'
        assert {(r['slot'], r['id']) for r in case['equipCases']} == {
            (slot, ident) for slot in (0, 1) for ident in ('pw-jungle-fatigues-auscam', 'pw-naked')}
        for row in case['equipCases']:
            assert row['status'] == 'PASS'
            slot, ident = row['slot'], row['id']
            assert row['before'] == row['previewState'], 'Preview changed the chosen costume before Equip'
            for name in ('chosen', 'controls', 'menuCostumes'):
                assert row['after'][name][slot] == ident
            assert row['after']['menuActors'][slot]['costume'] == ident
            assert row['visual']['count'] > 0 and not row['visual']['dialogOverflow']
            if row.get('screenshot'):
                assert digest(REPO / row['screenshot']['file']) == row['screenshot']['sha256']
    for relative, expected in core['initialFrozenEvidenceSHA256'].items():
        assert digest(SCOPE / 'qa' / relative) == expected, 'A preserved initial receipt changed: ' + relative
    name_index = next(i for i, report in enumerate(reports) if report.get('schema') == 'cqc.core-wardrobe-name-after-label-fix/1')
    name_report, name_path = reports[name_index], paths[name_index]
    assert name_report['TLSExceptionUsed'] is False
    assert name_report['resolvesCoreUIDSubtitleReserve'] is True
    previous_proof = name_report['previousWardrobeEvidence']
    previous_path = (name_path.resolve().parent / previous_proof['file']).resolve()
    assert digest(previous_path) == previous_proof['sha256']
    assert previous_path == paths[next(i for i, report in enumerate(reports) if report is core)].resolve()
    assert {case['width'] for case in name_report['cases']} == {390, 1440}
    assert len(name_report['physicallyInspectedScreenshots']) == 2
    for case in name_report['cases']:
        assert case['status'] == 'PASS'
        assert case['state']['name'] == case['state']['expectedProfileName'] == 'BIG BOSS — PEACE WALKER'
        assert case['state']['pixels'] > 0 and not case['state']['dialogOverflow']
        assert digest(REPO / case['screenshot']['file']) == case['screenshot']['sha256']
    for report, path in zip(reports, paths):
        source_hashes = dict(report.get('sourceSHA256', report.get('sourceHashes', {})))
        if report.get('htmlSHA256'):
            source_hashes['public/cqc/modules/unified-versus-v055.html'] = report['htmlSHA256']
        for source, expected in source_hashes.items():
            if source in pins and expected == pins[source]['sha256']:
                pins[source]['evidence'].append(path.resolve().relative_to(REPO).as_posix())
    assert all(pin['evidence'] for pin in pins.values()), 'A current delivery source has no matching UI receipt'
    return pins


def normalize_admissions(incoming, reviewed):
    """Keep the cumulative ledger compact; verify full approved options when supplied."""
    if isinstance(incoming, dict):
        incoming = incoming.get('admissions', incoming.get('costumes', []))
    by_id = {r['runtimeCostumeId']: r for r in reviewed}
    result = []
    for item in incoming:
        option = item.get('option', item)
        ident = option['id']
        signed = by_id[ident]
        uid = item['uid']
        historical = item.get('historicalCostumeId') or option.get('provenance', {}).get('historicalCostumeId')
        assert signed['status'] == 'approved' and uid == signed['uid'] == UID
        assert historical == signed['historicalCostumeId']
        if 'sprite' in option:
            entry = option['sprite']
            right = entry['actions']['idle']['frames'][0]
            left = entry['oppositeActions']['idle']['frames'][0]
            assert right['sha256'] == signed['rightSHA256'] and left['sha256'] == signed['leftSHA256']
            for side, frame in [('right', right), ('left', left)]:
                assert frame['rect'] == signed['geometry'][side]['rect']
                assert all(abs(a - b) < 1e-8 for a, b in zip(frame['pivot'], signed['geometry'][side]['pivot']))
        if 'directions' in item:
            assert set(item['directions']) == {'right', 'left'}
            for side in ('right', 'left'):
                assert item['directions'][side]['sha256'] == signed[side + 'SHA256']
        result.append({'uid': uid, 'id': ident, 'historicalCostumeId': historical,
                       'family': option.get('family', 'canonical'), 'label': option.get('label', ident),
                       'approvedViews': 2, 'canonical': True,
                       'rightSHA256': signed['rightSHA256'], 'leftSHA256': signed['leftSHA256']})
    return result

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--admissions', type=Path, required=True, help='Only newly approved pairs from this continuation')
    ap.add_argument('--review', type=Path, required=True, help='Independent report with all 26 costumes, including holds')
    ap.add_argument('--runtime-evidence', type=Path, required=True, help='Initial Core source-byte and frame evidence')
    ap.add_argument('--post-alias-evidence', type=Path, required=True, help='Final readback after the alias-count fix; initial proof remains intact')
    ap.add_argument('--ui-evidence', type=Path, action='append', required=True, help='Separate final UI readback after correction; repeat for HUD and wardrobe reports')
    ap.add_argument('--runtime-snapshot', type=Path, required=True)
    ap.add_argument('--optin-runtime-snapshot', type=Path, required=True)
    ap.add_argument('--runtime-observed-at', required=True)
    ap.add_argument('--output', type=Path, required=True)
    args = ap.parse_args()
    assert args.output.resolve().is_relative_to((SCOPE / 'tracking').resolve()), 'Keep the earlier tracking freeze intact'
    before = frozen_hashes()
    observed = datetime.fromisoformat(args.runtime_observed_at.replace('Z', '+00:00'))
    assert observed.tzinfo is not None and observed.date().isoformat() >= '2026-12-10'
    review = base.read(args.review)
    selection = base.read(SCOPE / 'input/selection.json')['rows']
    rows, selected = validate_review(review, selection)
    requested = set(selected)
    approved_rows = [r for r in rows if r['status'] == 'approved']
    approved = {r['runtimeCostumeId'] for r in approved_rows}
    admissions_input = args.admissions
    new = normalize_admissions(base.read(admissions_input), rows)
    assert len(new) == len(approved)
    assert {r.get('option', r)['id'] for r in new} == approved
    assert all(r['uid'] == UID for r in new)
    for r in new:
        ident = r.get('option', r)['id']
        assert r['historicalCostumeId'] == selected[ident]['costumeId']
        assert r.get('approvedViews') == 2
    evidence = base.read(args.runtime_evidence)
    source_readback = validate_runtime_sources(evidence, approved_rows)
    post_alias = base.read(args.post_alias_evidence)
    post_chain = validate_post_alias(post_alias, args.post_alias_evidence, args.runtime_evidence, args.review, args.runtime_snapshot, args.optin_runtime_snapshot, args.runtime_observed_at)
    ui_evidence = [base.read(path) for path in args.ui_evidence]
    assert all(report['status'] == 'PASS' for report in ui_evidence), 'The final HUD and wardrobe routes remain unverified'
    for report in ui_evidence:
        if report.get('schema') == 'cqc.mobile-combat-layout/1':
            validate_hud_evidence(report)
    final_ui_pins = validate_final_ui_evidence(ui_evidence, args.ui_evidence, post_alias)
    old = base.read(FROZEN / 'reconciliation.json')
    previous = {(r['uid'], r['id']) for r in old['existingRuntimeOptions']}
    previous_optin = {(r['uid'], r['id']) for r in old['optInRuntimeOptions']}
    runtime = base.read(args.runtime_snapshot)
    optin = base.read(args.optin_runtime_snapshot)
    now = {(r['uid'], r['id']) for r in runtime['variants']}
    now_optin = {(r['uid'], r['id']) for r in optin['variants']}
    assert previous <= now and previous_optin <= now_optin
    assert now - previous == {(UID, ident) for ident in approved}
    assert now_optin - previous_optin == {(UID, ident) for ident in approved}
    assert all((UID, ident) not in now and (UID, ident) not in now_optin for ident in requested - approved)
    assert (UID, LEGACY_P43) in previous and (UID, LEGACY_P43) in now
    evidence_path = args.review.resolve().relative_to(REPO).as_posix()
    runtime_evidence_path = args.runtime_evidence.resolve().relative_to(REPO).as_posix()
    legacy = {
        'uid': UID, 'runtimeCostumeId': LEGACY_P43,
        'status': 'requires_character_attribution_review',
        'existingOptionPreserved': True, 'newAdmissionInThisPass': False,
        'contradictoryEvidenceClaimed': False,
        'reason': 'Le rapprochement de la référence Konami aux recrues MSF ne suffit pas à affirmer cette tenue pour Snake ; l’option P43 reste conservée en attente de vérification de son attribution.',
        'scope': 'Qualification du suivi, sans suppression ni modification des pixels ou de l’option existante.'
    }
    args.output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='cqc-pw-tracking-') as scratch:
        stage = Path(scratch)
        cumulative = stage / 'admissions-cumulative.json'
        cumulative.write_text(json.dumps(old['newAdmissions'] + new, ensure_ascii=False, indent=2) + '\n')
        args.admissions = cumulative
        args.archive_manifest = REPO / 'public/cqc/data/costume-archives-p50-20261210.json'
        args.lot4_data = REPO / 'docs/cqc-reprise/2026-12-03/lot4/etat-lot4.json'
        args.final = True
        data = base.build(args)
        by_historical = {(r['uid'], r['historicalCostumeId']): r for r in rows}
        for row in data['archivedPoseEntries']:
            decision = by_historical.get((row['uid'], row['costumeId']))
            if decision:
                row['pwContinuationReviewStatus'] = decision['status']
                row['pwContinuationRuntimeCandidateId'] = decision['runtimeCostumeId']
                row['pwContinuationReviewReason'] = decision['reason']
                row['pwContinuationReviewEvidence'] = evidence_path
                if decision['status'] != 'approved':
                    assert not row['combatAdmissionFromThisReconciliation']
            if row.get('runtimeCostumeId') in approved:
                row['runtimeAdmissionEvidence'] = evidence_path
                row['runtimeSourceByteEvidence'] = runtime_evidence_path
        data['historicalSources'].append({
            'source': 'main raccordé PR31/32', 'commit': 'e3335fe1e6640b09ee376da84163b6d8ae64adff',
            'role': 'Base de cette continuation ; LOT3/4 déjà raccordés, tests navigateur portables',
        })
        data['limits'] = [s.replace('Les six nouvelles admissions Peace Walker', 'Les admissions Peace Walker cumulées') for s in data['limits']]
        data['limits'].append('Les réserves de la revue PW restent sans option jouable, même lorsqu’un dessin existe. Le doute d’attribution P43 N425G White est conservé sans le présenter comme une preuve contradictoire ni supprimer cette option existante.')
        data['pwCompletionReview'] = base.safe(review)
        data['pwPostAliasFixReadback'] = portable_evidence(post_alias)
        data['pwPostAliasProofChain'] = post_chain
        data['pwFinalUIReadbacks'] = [{'file': path.resolve().relative_to(REPO).as_posix(), 'sha256': digest(path), 'report': portable_evidence(report)} for path, report in zip(args.ui_evidence, ui_evidence)]
        data['pwFinalUISourcePins'] = final_ui_pins
        data['limits'].append('Les parcours HUD mobile et liste Vestiaire sont contrôlés après leurs corrections dans un reçu UI distinct. Ces parcours ne sont pas assimilés aux premières vérifications de toutes les frames ou à une nouvelle revue artistique.')
        data['pwRuntimeSourceByteReadback'] = base.safe(source_readback)
        from urllib.parse import urlparse
        for entry in data['pwRuntimeSourceByteReadback'].values():
            for fetched in entry.get('fetched', []):
                if fetched.get('url', '').startswith(('http://127.0.0.1:', 'http://localhost:')):
                    fetched['resourcePath'] = urlparse(fetched.pop('url')).path
        data['continuationScope'] = 'New PW approvals only; the cumulative world-generation receipts remain historical evidence from the earlier raccordement.'
        data['legacyAttributionConcerns'] = [legacy]
        data['summary'].update({
            'pwContinuationRequested': 26, 'pwContinuationApproved': len(approved),
            'pwContinuationHeld': sum(r['status'] == 'hold' for r in rows),
            'pwContinuationRejected': sum(r['status'] == 'rejected' for r in rows),
            'pwContinuationRuntimePairsBefore': len(previous),
            'pwContinuationOptInPairsBefore': len(previous_optin),
            'pwContinuationRuntimePairsAdded': len(approved),
            'legacyCharacterAttributionConcernsPreserved': 1,
        })
        (stage / 'README.md').write_text(tracking_readme(post_chain, rows, approved, previous, now, previous_optin, now_optin))
        base.write_outputs(data, stage)
        from openpyxl import load_workbook
        from openpyxl.styles import Alignment, Font, PatternFill
        original_book = stage / 'CQC_SUIVI_RACCORDEMENT_20261210.xlsx'
        book = load_workbook(original_book)
        ws = book.create_sheet('Revue PW continuation')
        fields = list(dict.fromkeys(k for row in rows for k in row))
        ws.append(fields)
        for row in base.safe(rows):
            values = [base.flat(row.get(k)) for k in fields]
            ws.append(["'" + v if isinstance(v, str) and v.startswith(('=', '+', '-', '@')) else v for v in values])
        ws.freeze_panes = 'A2'
        ws.auto_filter.ref = ws.dimensions
        for cell in ws[1]:
            cell.fill = PatternFill('solid', fgColor='183D35')
            cell.font = Font(color='FFFFFF', bold=True)
            cell.alignment = Alignment(wrap_text=True)
        for col in ws.columns:
            ws.column_dimensions[col[0].column_letter].width = 28
        final_book = stage / 'CQC_SUIVI_PW_20261210.xlsx'
        book.save(final_book)
        book.close()
        original_book.unlink()
        with (stage / 'pw-review.csv').open('w', newline='', encoding='utf-8-sig') as f:
            writer = csv.DictWriter(f, fieldnames=fields)
            writer.writeheader()
            writer.writerows({k: base.flat(v) for k, v in row.items()} for row in base.safe(rows))
        check = load_workbook(final_book, read_only=True, data_only=False)
        assert len(check.sheetnames) == 15
        assert check['Revue PW continuation'].max_row == 27
        assert check['Options runtime'].max_row == len(now) + 1
        assert check['Familles originales'].max_row == 3049
        assert check['Poses historiques'].max_row == 3370
        sheets = check.sheetnames
        check.close()
        assert frozen_hashes() == before, 'Earlier tracking freeze changed'
        receipt = {
            'schema': 'cqc.pw-completion-tracking-readback/1', 'status': 'PASS',
            'runtimeObservedAt': args.runtime_observed_at, 'sheets': sheets,
            'runtimePairs': len(now), 'optInRuntimePairs': len(now_optin),
            'previousRuntimePairsRetained': len(previous), 'previousOptInPairsRetained': len(previous_optin),
            'requested': 26, 'approved': len(approved), 'held': sum(r['status'] == 'hold' for r in rows),
            'rejected': sum(r['status'] == 'rejected' for r in rows), 'notAdmitted': 26 - len(approved),
            'review': evidence_path, 'reviewSHA256': digest(args.review),
            'runtimeEvidence': runtime_evidence_path, 'runtimeEvidenceSHA256': digest(args.runtime_evidence),
            'postAliasEvidence': args.post_alias_evidence.resolve().relative_to(REPO).as_posix(),
            'postAliasEvidenceSHA256': digest(args.post_alias_evidence),
            'postAliasProofChain': post_chain,
            'finalUIEvidence': [{'file': path.resolve().relative_to(REPO).as_posix(), 'sha256': digest(path)} for path in args.ui_evidence],
            'finalUISourcePins': final_ui_pins,
            'approvedOptionsInput': admissions_input.resolve().relative_to(REPO).as_posix(),
            'approvedOptionsInputSHA256': digest(admissions_input),
            'generatorSHA256': digest(__file__),
            'frozenParentTrackingUnchanged': True, 'frozenParentTrackingSHA256': before,
            'legacyAttributionConcernPreserved': legacy,
            'summary': data['summary'],
            'sha256': {p.name: digest(p) for p in stage.iterdir()
                       if p.is_file() and p.name not in {'readback.json', 'final-audit.json'}},
        }
        (stage / 'readback.json').write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + '\n')
        for p in stage.iterdir():
            if p.is_file():
                shutil.copyfile(p, args.output / p.name)
    assert frozen_hashes() == before, 'Earlier tracking freeze changed during publication'
    print(json.dumps({k: receipt[k] for k in ('status', 'runtimePairs', 'optInRuntimePairs', 'requested', 'approved', 'notAdmitted')}))


if __name__ == '__main__':
    main()
