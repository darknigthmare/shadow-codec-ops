import {groups} from './choix.mjs';
import {buildGallery} from '../controle-tenues/galerie.mjs';

await buildGallery(process.argv[2],[{series:'Ressac',groups,catalog:'CQC_RESSAC_ACTIONS'}],12);
