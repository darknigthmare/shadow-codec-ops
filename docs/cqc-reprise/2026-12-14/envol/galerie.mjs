import {groups} from './choix.mjs';
import {buildGallery} from '../controle-tenues/galerie.mjs';

await buildGallery(process.argv[2],[{series:'Envol',groups,catalog:'CQC_ENVOL_ACTIONS'}],105);
