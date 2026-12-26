import {auditVersus} from '../controle-tenues/versus.mjs';
import {groups} from './choix.mjs';

// Pin the original rest drawings independently of the action catalog.
const appearances=[
  ['completion44__gurlukovich_merc_44','official--assaut-bouclier',220,'assets/wardrobe-archive/of-023.png',[4,4,521,1184]],
  ['completion44__gurlukovich_merc_44','oc-cyborg-archive',220,'assets/wardrobe-archive/oc-059.png',[308,4,297,485]],
  ['completion44__gurlukovich_merc_44','oc-survive-archive',220,'assets/wardrobe-archive/oc-061.png',[1236,490,311,482]],
  ['completion44__gurlukovich_merc_44','oc-furry-archive',220,'assets/wardrobe-archive/oc-025.png',[4,524,330,513]],
  ['completion44__gurlukovich_merc_44','oc-metalgear-archive',220,'assets/wardrobe-archive/oc-052.png',[850,4,642,494]],
  ['completion44__gurlukovich_merc_44','oc-retro-archive',220,'assets/wardrobe-archive/oc-061.png',[291,976,274,482]],
  ['completion44__gurlukovich_merc_44','official--uniforme-tanker',220,'assets/wardrobe-archive/of-011.png',[458,4,667,1465]],
  ['completion44__gurlukovich_merc_44','zombie-archive',220,'assets/zombie-archive/p06.png',[4,509,309,500]],
  ['archive__raiden_vr','oc-cyborg-archive',204,'assets/wardrobe-archive/oc-140.png',[973,667,210,327]],
  ['archive__raiden_vr','oc-survive-archive',204,'assets/wardrobe-archive/oc-016.png',[4,4,519,957]],
  ['archive__raiden_vr','oc-furry-archive',204,'assets/wardrobe-archive/oc-113.png',[1221,1042,233,342]],
  ['archive__raiden_vr','oc-metalgear-archive',204,'assets/wardrobe-archive/oc-130.png',[624,690,356,337]],
  ['archive__raiden_vr','oc-retro-archive',204,'assets/wardrobe-archive/oc-144.png',[349,327,208,317]],
  ['archive__raiden_vr','oc-tuxedo-archive',204,'assets/wardrobe-archive/oc-134.png',[1157,341,204,333]],
  ['archive__raiden_vr','official--x-raiden-vr-adaptation',204,'assets/wardrobe-archive/x-raiden-vr.png',[0,0,1086,1448]],
  ['archive__raiden_vr','zombie-archive',204,'assets/zombie-archive/p17.png',[4,1023,212,333]],
  ['completion44__saintlogic_guard_44','oc-cyborg-archive',210,'assets/wardrobe-archive/oc-031.png',[520,4,512,512]],
  ['completion44__saintlogic_guard_44','oc-survive-archive',210,'assets/wardrobe-archive/oc-031.png',[1036,4,512,512]],
  ['completion44__saintlogic_guard_44','official--security-division-unmasked',210,'assets/wardrobe-archive/of-004.png',[4,4,585,1516]],
  ['completion44__saintlogic_guard_44','oc-furry-archive',210,'assets/wardrobe-archive/oc-023.png',[4,541,512,529]],
  ['completion44__saintlogic_guard_44','official--shield-guard',210,'assets/p69/acid2-shield-guard.png',[0,0,1229,1280]],
  ['completion44__saintlogic_guard_44','oc-metalgear-archive',210,'assets/wardrobe-archive/oc-051.png',[4,4,512,495]],
  ['completion44__saintlogic_guard_44','oc-tuxedo-archive',210,'assets/wardrobe-archive/oc-031.png',[4,520,512,512]],
  ['completion44__saintlogic_guard_44','zombie-archive',210,'assets/zombie-archive/p05.png',[545,1020,220,501]],
  ['core__snake_mg2','official--oxygen-cylinder',222,'assets/wardrobe-archive/complement-004.png',[896,4,477,986]],
  ['core__snake_mg2','official--bucket-cover',222,'assets/wardrobe-archive/of-039.png',[4,4,515,976]],
  ['core__snake_mg2','oc-cyborg-archive',222,'assets/wardrobe-archive/oc-035.png',[520,1036,512,512]],
  ['core__snake_mg2','dite-archive',222,'assets/dite-archive/p01.png',[419,4,289,504]],
  ['core__snake_mg2','oc-furry-archive',222,'assets/wardrobe-archive/oc-035.png',[1036,1036,512,512]],
  ['core__snake_mg2','oc-metalgear-archive',222,'assets/wardrobe-archive/oc-036.png',[4,4,512,512]],
  ['core__snake_mg2','oc-tuxedo-archive',222,'assets/wardrobe-archive/oc-036.png',[520,4,512,512]],
  ['core__snake_mg2','zombie-archive',222,'assets/zombie-archive/p05.png',[350,513,260,503]]
];

await auditVersus({appearances,groups,catalog:'CQC_RELAIS_ACTIONS',first:966,files:58,cells:32,
  output:process.env.CQC_RELAIS_SHEET});
