import {auditCore} from '../controle-tenues/core.mjs';

// Pin the five idle frames and other options captured on 5f578e69 before adding the new pages.
const cases=[
  ['core__bloody_brad',[
    'oc-survive-archive','oc-furry-archive','oc-metalgear-archive','oc-retro-archive','zombie-archive'
  ],'ea1298137deebbeae1666cd6ef856d0d6e1f03ad0d74bf92d671271a89e62c8b']
];

await auditCore({cases,catalog:'CQC_FLUX_ACTIONS',restFiles:4,commands:120});
