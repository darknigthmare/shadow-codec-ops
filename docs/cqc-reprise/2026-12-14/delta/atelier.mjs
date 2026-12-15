import {buildWorkshop} from '../controle-tenues/atelier.mjs';
import {groups} from './choix.mjs';

await buildWorkshop({groups,series:'DELTA',expected:80,initial:[[2,3],[3,0]]});
