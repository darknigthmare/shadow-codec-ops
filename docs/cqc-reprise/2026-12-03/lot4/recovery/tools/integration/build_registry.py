#!/usr/bin/env python3
"""Build a reviewed static costume registry from producer handoffs, without editing images."""
from pathlib import Path
import argparse
import copy
import hashlib
import json
import shutil
from PIL import Image

REPO = Path('/workspace/shadow-codec-ops')
RUNTIME = REPO / 'public/cqc'
REQUIRED_CHECKS = ('identity', 'costume', 'equipment', 'anatomicalSides', 'singleFigure', 'transparentBackground')
FAMILIES = {'retro','nextgen','cyborg','survive','metalgear','tuxedo','zombie','furry','canonical','alternate'}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def clean_sources(sources):
    index_path = REPO / 'docs/cqc-reprise/2026-12-03/lot4/references/costumes/index.json'
    index = json.loads(index_path.read_text())
    saved = {entry['sha256']:entry['file'] for entry in index['files']}
    def clean(value):
        if isinstance(value, dict):
            result = {key:clean(item) for key,item in value.items()
                      if not (isinstance(item, str) and item.startswith(('/tmp/','/workspace/','/mnt/data/')))}
            if result.get('url', '').startswith('project://'):
                result['url'] = 'https://github.com/darknigthmare/shadow-codec-ops/blob/af9c87ebe5e3f83af48df00c4331a4f1560cff80/' + result['url'].removeprefix('project://')
            if result.get('sha256') in saved:
                result['savedReference'] = saved[result['sha256']]
            return result
        if isinstance(value, list):
            return [clean(item) for item in value]
        return value
    return clean(sources)


def frame_for(row, direction):
    pose = copy.deepcopy(row['directions'][direction])
    path = Path(pose['file'])
    if not path.is_absolute():
        path = RUNTIME / path
    path = path.resolve()
    assert path.is_relative_to(RUNTIME.resolve()), path
    assert path.is_file() and path.suffix == '.png', path
    assert digest(path) == pose['sha256'], path
    with Image.open(path) as image:
        width, height = image.size
        assert image.mode == 'RGBA', (path, image.mode)
        assert image.getchannel('A').getextrema()[0] == 0, path
    rect = pose['rect']
    assert len(rect) == 4 and all(isinstance(value, (int,float)) for value in rect)
    x, y, w, h = rect
    assert x >= 0 and y >= 0 and w > 0 and h > 0 and x+w <= width and y+h <= height
    pivot = pose['pivot']
    assert len(pivot) == 2 and all(0 <= value <= 1 for value in pivot)
    bounds = pose.get('previewStatureBounds', {'left':0,'top':0,'right':w,'bottom':h})
    assert 0 <= bounds['left'] < bounds['right'] <= w
    assert 0 <= bounds['top'] < bounds['bottom'] <= h
    standing_height = pose.get('bodyHeight', bounds['bottom'] - bounds['top'])
    assert standing_height > 0 and abs(standing_height - bounds['bottom'] + bounds['top']) < .001
    assert abs(pivot[1] * h - bounds['bottom']) < .001, (path, pivot, bounds)
    frame = {'file': str(path.relative_to(RUNTIME)), 'sha256': pose['sha256'],
             'rect': rect, 'pivot': pivot,
             'previewDatumX': pose.get('previewDatumX', w * pivot[0]),
             'previewStatureBounds': bounds}
    return frame, standing_height, path


def build_option(row):
    uid, ident, family = row['uid'], row['id'], row['family']
    assert family in FAMILIES and ident != 'original' and ident
    assert all(row['review']['checks'].get(key) is True for key in REQUIRED_CHECKS), row
    assert row['review']['status'] == 'approved', row
    sources = clean_sources(row['sources'])
    assert sources and all(source.get('url', '').startswith('https://') for source in sources)
    right, right_height, right_path = frame_for(row, 'right')
    left, left_height, left_path = frame_for(row, 'left')
    # The renderer keys normalization by source file, so a different authored height
    # requires a second byte-identical image path. Pixels are never resampled.
    if right['file'] == left['file'] and right_height != left_height:
        alias = left_path.with_name(left_path.stem + '-left' + left_path.suffix)
        if alias.exists() and digest(alias) != left['sha256']:
            evidence = json.loads(Path('/tmp/cqc-lot4-20261203/integration/root-art-review.json').read_text())
            previous = {entry['sha256'] for entry in evidence.get('history', [])}
            assert digest(alias) in previous, 'Untracked existing alias would be overwritten: ' + str(alias)
        if not alias.exists() or digest(alias) != left['sha256']:
            shutil.copyfile(left_path, alias)
        left['file'] = str(alias.relative_to(RUNTIME))
    if right_path == left_path:
        x,y,w,h = right['rect']; u,v,p,q = left['rect']
        assert x+w <= u or u+p <= x or y+h <= v or v+q <= y, 'Direction crops overlap'
    canonical = row['canonical']
    provenance = {'kind':'canonical-game-costume' if canonical else 'original-character-costume',
                  'sourceUID':uid, 'originalDesign':not canonical,
                  'canonicalAppearanceAttested':canonical, 'sources':sources}
    if canonical:
        assert family == 'canonical'
        provenance.update(incarnation=row['incarnation'], costumeName=row['costumeName'])
    review = copy.deepcopy(row['review'])
    assert review.get('reviewer') and review.get('reviewedAt') and isinstance(review.get('limits'), list)
    review['sources'] = sources
    review.setdefault('sourceKind', 'official-game-reference' if canonical else 'original-character')
    sprite = {'uid':uid,'name':row['name'],'game':row['game'],'incarnation':row['incarnation'],
              'coverage':'static-pose','displayHeight':row.get('displayHeight',230),
              'baseFrameHeight':right_height,
              'sourceFrameHeights':{right['file']:right_height,left['file']:left_height},
              'facing':1,'mirror':False,'fallbackMissingActions':False,
              'renderStyle':row.get('renderStyle', 'pixel' if family == 'retro' else 'painted'),'review':review,
              'actions':{'idle':{'fps':0,'loop':True,'frames':[right]}},
              'oppositeActions':{'idle':{'fps':0,'loop':True,'frames':[left]}},
              'nativeDirectionRegions':{'schema':'cqc.native-direction-regions/1','uid':uid,
                 'regions':[{'face':face,'file':frame['file'],'sha256':frame['sha256'],'rect':frame['rect']}
                            for face,frame in [(1,right),(-1,left)]]}}
    if not canonical:
        sprite['costumeConcept']={**copy.deepcopy(row.get('concept') if isinstance(row.get('concept'), dict) else {'brief':row.get('concept', '')}), 'schema':'cqc.costume-design/1','sourceUID':uid,'family':family,
                                 'originalDesign':True,'canonicalAppearanceAttested':False}
    option = {'id':ident,'label':row['label'],'family':family,'provenance':provenance,
              'assetReview':{'status':'verified','independentArt':True,
                             'reviewer':review['reviewer'],'reviewedAt':review['reviewedAt']},
              'sprite':sprite}
    for key in ('MGRDesignReviewed','fullCyberneticBodyReviewed','personalizedDesignReviewed'):
        if key in row.get('assetReview', {}) or key in review:
            option['assetReview'][key] = row.get('assetReview', {}).get(key, review.get(key))
    return {'uid':uid,'option':clean_sources(option)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path, help='Normalized handoff JSON with a costumes list')
    parser.add_argument('--output', type=Path, default=RUNTIME/'src/cqc-lot4-static-costumes-20261203.js')
    args = parser.parse_args()
    incoming = json.loads(args.input.read_text())['costumes']
    assert incoming
    keys = [(row['uid'], row['id']) for row in incoming]
    assert len(keys) == len(set(keys))
    additions = []
    for row in incoming:
        try:
            additions.append(build_option(row))
        except AssertionError as error:
            raise AssertionError(row['uid'] + ':' + row['id'] + ' — ' + str(error)) from error
    source = """/* Reviewed static LOT4 costumes. Late roster profiles register after native admission. */
(function (root) {
  'use strict';
  if (root.CQC_LOT4_STATIC_COSTUMES_20261203) return;
  const additions = %s;
  const api = root.CQC_PASS19_COSTUMES;
  const pending = new Map(additions.map(item => [item.uid + ':' + item.option.id, item]));
  const admitted = [];
  let previousAddRoster = null;
  let wrappedAddRoster = null;

  function install() {
    const available = [...pending.values()].filter(({uid}) =>
      root.CQC_PASS19_COSTUME_REQUEST_DATA?.entries?.[uid]
      || root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[uid]);
    if (available.length) {
      for (const {uid, option} of available) {
        const original = root.CQC_COMBAT_SPRITES.getEntry(uid);
        if (original) option.sprite.displayHeight = original.displayHeight;
      }
      api.registerBatch(available);
      for (const {uid, option} of available) {
        const key = uid + ':' + option.id;
        pending.delete(key);
        admitted.push(key);
      }
    }
    if (!pending.size && wrappedAddRoster && api.addRoster === wrappedAddRoster) {
      api.addRoster = previousAddRoster;
    }
    return {accepted: admitted.length, pending: pending.size};
  }

  root.CQC_LOT4_STATIC_COSTUMES_20261203 = Object.freeze({
    version: 'lot4-static-costumes-20261203/1',
    coverage: 'static-pose',
    requested: additions.length,
    get accepted() { return admitted.length; },
    get keys() { return Object.freeze([...admitted]); },
    get pending() { return Object.freeze([...pending.keys()]); },
    install
  });
  install();
  if (pending.size) {
    previousAddRoster = api.addRoster;
    wrappedAddRoster = function addRosterWithLot4() {
      const result = previousAddRoster.apply(this, arguments);
      install();
      return result;
    };
    api.addRoster = wrappedAddRoster;
  }
})(globalThis);
""" % json.dumps(additions, ensure_ascii=False, indent=2)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(source)
    Path('/tmp/cqc-lot4-20261203/integration/normalized-additions.json').write_text(json.dumps(additions,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'costumes':len(additions),'output':str(args.output),'sha256':digest(args.output)}))

if __name__ == '__main__':
    main()
