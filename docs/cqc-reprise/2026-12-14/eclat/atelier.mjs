import {buildWorkshop} from '../controle-tenues/atelier.mjs';
import {groups} from './choix.mjs';

await buildWorkshop({groups,series:'ECLAT',expected:12,expanded:true,initial:[[0,4],[1,0]]});
