import {buildWorkshop} from '../controle-tenues/atelier.mjs';
import {groups} from './choix.mjs';

await buildWorkshop({groups,series:'ENVOL',expected:105,initial:[[0,1],[1,0]]});
