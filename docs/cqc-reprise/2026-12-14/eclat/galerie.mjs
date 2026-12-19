import {groups as flux} from '../flux/choix.mjs';
import {groups as eclat} from './choix.mjs';
import {buildGallery} from '../controle-tenues/galerie.mjs';

await buildGallery(process.argv[2],[
  {series:'Flux',groups:flux,catalog:'CQC_FLUX_ACTIONS'},
  {series:'Éclat',groups:eclat,catalog:'CQC_ECLAT_ACTIONS'}
],32,24);
