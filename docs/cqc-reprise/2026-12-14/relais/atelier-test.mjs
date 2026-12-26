import {testWorkshop} from '../controle-tenues/atelier-test.mjs';

const mercenary='completion44__gurlukovich_merc_44',raiden='archive__raiden_vr';
await testWorkshop({
  actors:4,outfits:32,leftViews:0,complete:true,
  variants:[[mercenary,'GURLUKOVICH MERCENARY'],[raiden,'RAIDEN VR']],
  duel:[mercenary,raiden]
});
