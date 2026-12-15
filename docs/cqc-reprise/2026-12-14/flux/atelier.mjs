import {buildWorkshop} from '../controle-tenues/atelier.mjs';
import {groups} from './choix.mjs';

await buildWorkshop({groups,series:'FLUX',expected:20,initial:[[0,3],[3,3]]});
