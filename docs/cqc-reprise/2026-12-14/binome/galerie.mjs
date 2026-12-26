import {copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {groups,workshop} from './choix.mjs';
import {buildGallery} from '../controle-tenues/galerie.mjs';

const out=process.argv[2];
await buildGallery(out,[{series:'Binôme',groups,catalog:'CQC_BINOME_ACTIONS'}],18);
if(process.argv.includes('--complet')){
  const {buildWorkshop}=await import('../controle-tenues/atelier.mjs');
  await buildWorkshop(workshop,resolve(out,'Atelier.html'));
  for(const [src,dest] of [
    ['accueil.html.in','Ouvrir.html'],['selection.mp4','Selection.mp4'],
    ['tenues.jpg'],['Progression.html'],['Cadrage.xlsx'],
    ['../registre/CQC-Animations-20261214.xlsx','CQC-Animations-Binome.xlsx'],
    ['../registre/commandes-binome.csv','commandes-binome.csv']
  ])await copyFile(new URL(src,import.meta.url),resolve(out,dest||src));
}
