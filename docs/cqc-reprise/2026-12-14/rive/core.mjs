import {auditCore} from '../controle-tenues/core.mjs';

// Pin source geometry and the rest of the wardrobe at 9dd7e9b8.
const cases=[
  ['core__chris_jenner',[
    'oc-cyborg-archive','dite-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],'9481e4b557e53d45c01f9a8c0d4c23de12a9b4075cd657aa24b319fc241af3b4'],
  ['core__ed_mgs4',[
    'oc-cyborg-archive','oc-survive-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],'ecadf726d23c115fda985080a68e7c104a2eb09f787f3a7f0fab487e7dc96bb7'],
  ['core__gene',[
    'dite-archive','oc-furry-archive','oc-metalgear-archive',
    'oc-retro-archive','zombie-archive'
  ],'9c156f13c6ee68af2647aeda8108eea4884b02f1748cf02b589ccaa361043cb4'],
];

await auditCore({cases,catalog:'CQC_RIVE_ACTIONS',restFiles:12,commands:360});
