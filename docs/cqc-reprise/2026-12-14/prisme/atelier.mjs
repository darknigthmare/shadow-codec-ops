import {buildWorkshop} from '../controle-tenues/atelier.mjs';
import {groups} from './choix.mjs';

await buildWorkshop({groups,series:'PRISME',expected:120,initial:[[14,0],[15,1]]});
