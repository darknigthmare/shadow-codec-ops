import {groups} from './choix.mjs';
import {buildGallery} from '../controle-tenues/galerie.mjs';

await buildGallery(process.argv[2],[{series:'Sillage',groups,catalog:'CQC_SILLAGE_ACTIONS'}],12);
