import {groups} from './choix.mjs';
import {buildGallery} from '../controle-tenues/galerie.mjs';

await buildGallery(process.argv[2],[{series:'Bastion',groups,catalog:'CQC_BASTION_ACTIONS'}],27);
