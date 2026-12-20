import {groups} from './choix.mjs';
import {buildGallery} from '../controle-tenues/galerie.mjs';

await buildGallery(process.argv[2],[{series:'Vigie',groups,catalog:'CQC_VIGIE_ACTIONS'}],48);
