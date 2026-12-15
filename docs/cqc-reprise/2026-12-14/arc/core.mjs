import {auditCore} from '../controle-tenues/core.mjs';

// Pin source geometry and the rest of the wardrobe at 2794e5f0.
const cases=[
  ['core__fox_mg2',[
    'oc-cyborg-archive','dite-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],'6b00f91f1cce9e952ff6f40f942fd97f1d782a6f5511b5520b78633262603ca4'],
  ['core__raikov_mgs3',[
    'cyborg','dite-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],'b660dd36133cb08d309add9e33b6cc650889fba4b39238b73ae898462ff36e5f'],
  ['core__leone',[
    'oc-survive-archive','oc-furry-archive','oc-metalgear-archive',
    'oc-retro-archive','zombie-archive'
  ],'fc12fb6acd488291369e99bc4e9c56aa17fcd858aca4534fcca75f56b5b71db5'],
];

await auditCore({cases,catalog:'CQC_ARC_ACTIONS',restFiles:13,commands:410});
