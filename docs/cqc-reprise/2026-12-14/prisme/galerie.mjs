import {groups} from './choix.mjs';
import {buildGallery} from '../controle-tenues/galerie.mjs';

// A smaller export contains four complete profiles including both Rose incarnations together.
const part=Number(process.argv[3]??0);
if(!Number.isInteger(part)||part<0||part>5)throw Error('Choisir un volume de 1 à 5 ou le lot complet.');
const offset=part?(part-1)*4:0;
const selected=part?groups.slice(offset,offset+4):groups;
await buildGallery(process.argv[2],[
  {series:'Prisme',groups:selected,catalog:'CQC_PRISME_ACTIONS',first:6*offset}
],part?24:120,part?0:53);
