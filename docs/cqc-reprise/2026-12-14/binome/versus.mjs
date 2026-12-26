import {auditVersus} from '../controle-tenues/versus.mjs';
import {groups} from './choix.mjs';

// Pin the original rest drawings independently of the action catalog.
const appearances=[
  ['archive__ddog','official--battle-dress',145,'assets/wardrobe-archive/of-052.png',[4,652,694,642]],
  ['archive__ddog','oc-cyborg-archive',145,'assets/wardrobe-archive/oc-104.png',[4,414,487,404]],
  ['archive__ddog','oc-survive-archive',145,'assets/wardrobe-archive/oc-104.png',[1086,4,490,404]],
  ['archive__ddog','oc-furry-archive',145,'assets/wardrobe-archive/oc-077.png',[4,4,508,438]],
  ['archive__ddog','oc-metalgear-archive',145,'assets/wardrobe-archive/oc-078.png',[866,4,512,426]],
  ['archive__ddog','official--sneaking-suit-stun',145,'assets/wardrobe-archive/of-052.png',[4,4,690,644]],
  ['archive__ddog','official--tactical-fulton',145,'assets/wardrobe-archive/of-052.png',[698,4,696,643]],
  ['archive__ddog','oc-tuxedo-archive',145,'assets/wardrobe-archive/oc-077.png',[430,446,491,434]],
  ['archive__ddog','zombie-archive',145,'assets/zombie-archive/p12.png',[486,936,491,428]],
  ['archive__snake_tts','oc-cyborg-archive',225,'assets/wardrobe-archive/oc-029.png',[520,1036,512,512]],
  ['archive__snake_tts','oc-survive-archive',225,'assets/wardrobe-archive/oc-030.png',[4,4,512,512]],
  ['archive__snake_tts','oc-furry-archive',225,'assets/wardrobe-archive/oc-029.png',[1036,1036,512,512]],
  ['archive__snake_tts','oc-metalgear-archive',225,'assets/wardrobe-archive/oc-107.png',[914,399,516,383]],
  ['archive__snake_tts','official--smoking',225,'assets/wardrobe-archive/complement-003.png',[855,4,464,989]],
  ['archive__snake_tts','official--smoking-archives',225,'assets/wardrobe-archive/restauration-003.png',[4,4,540,1316]],
  ['archive__snake_tts','oc-tuxedo-archive',225,'assets/wardrobe-archive/oc-030.png',[520,4,512,512]],
  ['archive__snake_tts','zombie-archive',225,'assets/zombie-archive/p07.png',[1187,1004,225,494]],
  ['archive__snake_tts','official--torse-nu',225,'assets/wardrobe-archive/of-014.png',[595,4,533,1407]]
];

await auditVersus({appearances,groups,catalog:'CQC_BINOME_ACTIONS',first:998,files:30,cells:18,
  output:process.env.CQC_BINOME_SHEET});
