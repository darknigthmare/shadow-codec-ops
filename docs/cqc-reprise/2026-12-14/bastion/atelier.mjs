import {buildWorkshop} from '../controle-tenues/atelier.mjs';
import {groups} from './choix.mjs';

await buildWorkshop({groups,series:'BASTION',expected:27,initial:[[0,0],[0,1]]});
