import {buildWorkshop} from '../controle-tenues/atelier.mjs';
import {groups} from './choix.mjs';

await buildWorkshop({groups,series:'ONDE',expected:106,initial:[[0,3],[11,6]]});
