import {auditCore} from '../controle-tenues/core.mjs';

// Pin source geometry and the rest of the wardrobe at 18fea19f.
const cases=[
  ['core__null_mpo',[
    'dite-archive','oc-furry-archive','oc-metalgear-archive',
    'oc-retro-archive','zombie-archive'
  ],'a6802eddf15ed604ad1e0beb950e198b0dc2e6b347d5ed7d59d8ccb99dc926c0'],
  ['core__olga_ninja',[
    'oc-cyborg-archive','dite-archive','oc-furry-archive',
    'oc-retro-archive','zombie-archive'
  ],'ba146999b08e87a129e349bd09f4ed984a9ee1c2809afcd56b7b5f983a74c0b2'],
  ['core__pyro',[
    'cyborg','oc-survive-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],'3f074493dad35d5c1ba267d40089f27d848d25939f7f6217b76a9c446c664cc7'],
  ['core__python_mpo',[
    'dite-archive','oc-furry-archive','oc-metalgear-archive',
    'oc-retro-archive','zombie-archive'
  ],'aab069dac8414a8d6d579130eca337daa684d03ff32385249baea79e5761fcee'],
  ['core__campbell_mpo',[
    'cyborg','dite-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],'0b8045dabe27dd7c305fc4e6a240c1677954825bd4f01d56f02d1f5e1f80b907'],
  ['core__hawk',[
    'cyborg','dite-archive','oc-furry-archive',
    'oc-metalgear-archive','zombie-archive'
  ],'c07d47df61875226bd239233aff11779d6ea010739bcd7e3152286a2d3a3f35c'],
  ['core__fury',[
    'cyborg','oc-survive-archive','oc-furry-archive',
    'oc-retro-archive','zombie-archive'
  ],'00d0b04a905408e5eff049112b5388e9aea98fb248f12ade90151f4592cdd0a2'],
];

await auditCore({cases,catalog:'CQC_DELTA_ACTIONS',restFiles:28,commands:840});
