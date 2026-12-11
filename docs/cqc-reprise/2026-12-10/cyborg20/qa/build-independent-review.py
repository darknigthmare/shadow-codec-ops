"""Assemble the independent decisions after physical source/candidate inspection.
Run geometry validation first; Node signs the final JSON.stringify projections.
"""
from pathlib import Path
from datetime import datetime,timezone
import json,hashlib
from PIL import Image
ROOT=Path(__file__).resolve().parents[5];SCOPE=ROOT/'docs/cqc-reprise/2026-12-10/cyborg20';QA=SCOPE/'qa'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
sel=json.loads((SCOPE/'input/selection.json').read_text());selmap={r['uid']:r for r in sel['rows']}
verification=json.loads((QA/'geometry-verification.json').read_text());assert verification['status']=='PASS' and verification['viewsPassed']==40
# Each listed PNG and source below was physically inspected by this independent reviewer.
raw='''core__fear|fear-right-01|fear-left-02|core__fear-original-promo-0044.jpg|Fear PS2 face and white temples, right-hand crossbow/right hip case and left chest pen retained; camouflaged ceramic plates, exposed synthetic tendons and joint actuators form a real personalized cyborg body.
core__end|end-right-01|end-left-02|core__end-konami-end.gif|Elderly bald painted scalp, beard, headset and left parrot retain The End; layered leaf armor surrounds real mechanical limbs. Left02 preserves right trigger hand and left support hand, left satchel and bird.
core__fury|fury-right-01|fury-left-01|core__fury-konami-fury.gif|Dark copper cosmonaut visor, paired tanks and physical flamethrower preserve Fury; independent left projection with right trigger hand and rebuilt segmented black chassis, without clothing-only metallic treatment.
core__volgin|volgin-right-02|volgin-left-01|volgin-cu.jpg|Blond scarred MGS3 Volgin, huge fists, red gauntlets/boots, green double-row officer shell and right-to-left sash; exposed internal actuators and long independent armor panels preserve identity without MGSV substitution.
core__raikov_mgs3|raikov-right-01|raikov-left-01|raikov-original.jpg|Young original Raikov face, blond hair, officer cap, left ribbons/right holster and right-to-left strap retained in both directions; uniform codes become segmented military chassis with exposed tendons.
core__vamp|vamp-right-01|vamp-left-02|vamp-official-c10.jpg|MGS2 Vamp long dark hair, facial hair and forehead mark retained; dark full mechanical body with right abdominal port, brown knife harness and consistent anatomical RIGHT knife hand after left02 replacement.
core__fatman|fatman-right-02|fatman-left-03|fatman-official-chara.gif|Round massive bald Fatman profile and bomb-disposal collar interpreted as heavy independent metal shell; five wheels on EACH skate, intact mechanical fingers and stable LEFT gun hand as explicit invented-design choice.
core__amanda_pw|amanda-right-01|amanda-left-01|amanda-pw-original-concept.jpg|Peace Walker Amanda face, short brown hair, toothpick, yellow scarf and right red-white armband retained; olive segmented plates and rebuilt limbs with visible artificial tendons keep a distinct full cybernetic body.
core__snake_gz|snake-gz-right-01|snake-gz-left-03|gz-official-p8b.jpg,gz-official-p9b.jpg|Ground Zeroes Big Boss face/beard, anatomical RIGHT eyepatch, dark sneaking/MSF codes and olive harness retained, no horn or Venom substitution; right pistol and right custom holster consistent after left03.
core__jonathan_mpo|jonathan-mpo-right-02|jonathan-mpo-left-05|35-POpsU5027.png,38-POpsU5032.png,18-Johnathan1.jpg|Original PSP first-recruit masked portrait/recruitment context supports Jonathan attribution with stated limits. Tan ceramic chassis, dark balaclava and twin harness retained; empty fists, AK slung right shoulder to left hip and right black/tan cases stay consistent after left05.
core__snake_gb|snake-right-01|snake-left-02|snake-konami.gif|Ghost Babel youthful clean face, brown hair/navy bandana and violet codes retained; actual rebuilt tendon chassis. Right pistol/holster and left double-slot shoulder plate remain anatomically stable after left02.
core__hawk|hawk-right-01|hawk-left-02|hawk-konami.gif|Slasher Hawk long dark hair/bandana, reddish synthetic muscle, violet plates, left bird and right boomerang retained. Left02 turns torso/pelvis and both boots left, with preserved asymmetric equipment.
core__owl|owl-right-01|owl-left-02|owl-konami.gif|Only the original male Marionette Owl controller is represented, not either puppet. Violet hair/lapel codes become mechanical rib/actuator chassis; right control spool and left crimson hip plates remain fixed after left02.
core__pyro|pyro-right-01|pyro-left-02|pyro-konami.gif|Pyro Bison bulky crouched figure, white hair, blue scalp markings and copper fuel pack retained. Exposed synthetic muscles and violet armor form full cyborg body; left02 keeps right trigger hand/copper arm and left support hand.
core__viper|viper-right-01|viper-left-02|viper-konami.gif|Black Arts Viper salmon hair and violet/ivory identity retained, with enlarged anatomical LEFT mechanical forearm and three fins, left double-chevron thigh and right diagonal marker; genuinely independent opposite camera.
core__snake_acid2|snake-right-01|snake-left-02|acid2-snake.jpg|Separate AC!D2 Snake incarnation keeps brown hair/stubble/navy bandana, scarf and cobalt/sand palette. Full segmented chassis retains right hanging case and left forearm terminal in both independent views.
core__venus|venus-right-01|venus-left-02|acid2-venus.jpg|AC!D2 Venus blonde mid-length hair, red/black/ivory codes and thigh bands retained in full mechanical female chassis. Left02 fixes left body/boots direction while preserving left black and right brown cases.
core__campbell_mpo|campbell-right-01|campbell-left-02|mpo-campbell-page18.png|Young Portable Ops Roy Campbell matches original published model reference, not older Campbell: wavy blond hair, forehead dressing, camo and ivory chest bands become mechanical chassis; left watch and true left-facing boots retained.
roster50__zero_mgs3|zero-right-01|zero-left-01|mgs3-zero.gif|Mature original MGS3 Zero face/moustache, headset, brown collar and black/green command codes preserved in rebuilt metal body; left terminal and camouflage thigh shells stay coherent across both cameras.
roster50__sigint_mgs3|sigint-right-01|sigint-left-01|mgs3-sigint.gif|Young original MGS3 SIGINT face/cap and olive-brown technician/camo codes retained; copper-core segmented engineering body, right hip case and genuinely redrawn opposing hand gesture, without later-age substitution.'''
notes={}
for line in raw.splitlines():
 uid,r,l,refs,reason=line.split('|',4);notes[uid]={'right':r,'left':l,'sourceBasenames':refs.split(','),'reason':reason}
assert len(notes)==20
handoffs={g:json.loads((SCOPE/g/'handoff.json').read_text()) for g in 'abcd'}
refs=[]
for h in handoffs.values():
 for c in h['costumes']:refs.extend(c['references'])
refs.extend(json.loads((SCOPE/'input/jonathan-research/references.json').read_text())['references'])
refmap={Path(r['file']).name:r for r in refs if r.get('file') and r.get('url') and r.get('sha256')}
common_limits=['Invented personalized cyborg costume inspired by MGR mechanical art direction; not an official alternate outfit, new character or age/incarnation merge.', 'Closest-supported identity reinterpretation from the cited original-edition references; absolute1:1 or source-model/texture extraction is not certified.', 'Two static native drawings only. No new animation, source-game movement timing, action coverage or native UHD4K is certified.', 'Hidden joints, tiny insignia/text/finger details and concealed surfaces are reconstructed. Native alpha1..8 residuals and hidden RGB are preserved unedited; alpha8 crop is presentation metadata.', 'Original action sprites and prior costumes keep their previous status; preserved bytes do not recertify old Original art.']
rows=[];originals=[]
for selected in sel['rows']:
 uid=selected['uid'];g=selected['productionGroup'];h=handoffs[g];producer=next(r for r in h['costumes'] if r['uid']==uid);note=notes[uid]
 assert sha(SCOPE/g/'handoff.json')==verification['handoffSHA256'][g]
 geometry={}
 for side in ['right','left']:
  v=producer[side];assert Path(v['file']).stem==note[side];p=ROOT/v['file'];assert sha(p)==v['sha256'];assert v['displayHeight']==selected['displayHeight']
  geometry[side]={k:v[k] for k in ['rect','pivot','previewDatumX','previewStatureBounds','bodyHeight','nativeDimensions','bodyBounds','displayHeight']}
  record=next(r for r in verification['results'] if r['uid']==uid and r['direction']==side);assert record['status']=='PASS'
  geometry[side].update({'supportContacts':v['contacts'],'datumEvidence':v['bodyGroundAnchorMethod'],'statureEvidence':v.get('headCoreAnnotation') or 'Main crown/helmet-to-measured lower boot or skate tangent, excluding separate weapon/backpack/bird and loose high hair where annotated.','independentAlpha8Bounds':record['alpha8Bounds'],'independentEdgeAlphaMax':record['edgeAlphaMax'],'independentPixelsEdited':False})
 sources=[]
 for basename in note['sourceBasenames']:
  r=refmap[basename];assert sha(ROOT/r['file'])==r['sha256'];Image.open(ROOT/r['file']).verify()
  sources.append({k:r[k] for k in ['file','url','sha256','scope']})
  sources[-1]['physicallyViewedByIndependentQA']=True
 limits=list(common_limits)
 if uid=='core__fear':limits.append('Historical generation guard remains archived. The explicit user continuation covers this same UID/family; new successful requests are retained without relabeling or deletion of historical refusals.')
 if uid=='core__fatman':limits.append('Five native wheels per skate retained. LEFT gun hand is a consistent invented-chassis design choice; these references do not independently certify canonical gun handedness.')
 if uid=='core__snake_gz':limits.append('The source captures attest the GZ face/eyepatch and body context; exact WU pistol/suppressor geometry and the chosen chassis holster layout are reconstructed, not certified canonical equipment geometry.')
 if uid=='core__jonathan_mpo':limits.append('Attribution uses original PSP first-recruit narrative and masked portrait from the LP, including its Johnathan avatar spelling. No named-HUD capture is certified; concealed face, exact hidden palette/weave and slung rifle details remain reconstructed. The rejected Rat Patrol MGS4 search result is not a source.')
 if uid=='core__owl':limits.append('Male controller only; this static costume adds neither separate puppets nor their animations.')
 row={'uid':uid,'sourceUID':uid,'runtimeCostumeId':'cyborg','family':'cyborg','kind':'original-design','label':'Châssis cybernétique','sourceKind':'original-character','status':'approved','verdict':'approved_closest_supported_static_pair','reason':note['reason'],'displayHeight':selected['displayHeight'],'officialAlternateCostume':False,'originalAppearancePreserved':True,'rightSHA256':producer['right']['sha256'],'leftSHA256':producer['left']['sha256'],'rightFile':producer['right']['file'],'leftFile':producer['left']['file'],'geometry':geometry,'sources':sources,'limits':limits,'geometryValidated':True,'nativePixelBytesUnchanged':True,'rightPhysicallyViewed':True,'leftPhysicallyViewed':True,'directionsIndependentlyAuthored':True,'mirroringUsed':False,'absolute1to1Certified':False,'nativeUHD':False,'staticOnly':True,'animationsCertified':False,'producerGenerationEvidence':{'file':h['generationLedger'],'sha256':sha(ROOT/h['generationLedger']),'qualification':'Distinct exact image_gen requests and tool originals verified against each selected PNG; superseded drawings and historical failures remain in producer ledgers.'},'producerHandoff':{'file':str((SCOPE/g/'handoff.json').relative_to(ROOT)),'sha256':verification['handoffSHA256'][g]},'fidelityStatus':'closest_supported','reviewedAtUTC':datetime.now(timezone.utc).isoformat()}
 rows.append(row)
 original=selected['baseOriginal'];assert sha(ROOT/original['file'])==original['sha256'];Image.open(ROOT/original['file']).verify();originals.append({'uid':uid,'file':original['file'],'sha256':original['sha256'],'displayHeight':original['displayHeight'],'originalArtRecertified':False,'bytesPreserved':True,'independentNativeDecode':True})
report={'schema':'cqc.cyborg20-independent-art-review/1','reviewer':'world_gap_audit independent agent','status':'PASS','baseMain':sel['baselineMain'],'selectionSHA256':sha(SCOPE/'input/selection.json'),'sourcePixelsEditedByReviewer':False,'absolute1to1Certified':False,'nativeUHD':False,'costumes':rows,'approvedPairs':20,'heldPairs':0,'approvedNativePNGs':40,'originalSourcePinsVerified':20,'originalArtRecertified':False,'originalSourcePinEvidence':originals,'observedAtUTC':datetime.now(timezone.utc).isoformat(),'nativeGenerationTool':'image_gen.imagegen','generationModelVersion':'provider-version-not-reported','modelVersionQualification':'Native returned files and dimensions verified; no model version or UHD resolution inferred.','qualification':'Physical visual review of all40 selected native PNGs and cited identity references, independent source-byte/geometry checks, and light/dark browser composite inspection. Browser gameplay/equip/readiness and physics are owned by separate runtime QA; this art verdict certifies only the qualified static pairs.'}
(QA/'art-review-unsigned.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
(QA/'visual-decisions.json').write_text(json.dumps(notes,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'status':'UNSIGNED_PENDING_NODE_SIGNATURE','pairs':len(rows),'views':2*len(rows),'sourceReferences':sum(len(r['sources']) for r in rows)}))
