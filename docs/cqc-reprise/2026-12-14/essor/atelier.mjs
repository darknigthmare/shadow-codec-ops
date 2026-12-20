import {buildWorkshop} from '../controle-tenues/atelier.mjs';
import {groups} from './choix.mjs';

await buildWorkshop({groups,series:'ESSOR',expected:50,initial:[[8,0],[0,2]]});
