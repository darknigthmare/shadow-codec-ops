import {copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {groups,workshop} from './choix.mjs';
import {buildGallery} from '../controle-tenues/galerie.mjs';

const out=process.argv[2];
await buildGallery(out,[{series:'Escale',groups,catalog:'CQC_ESCALE_ACTIONS'}],48);
if(process.argv.includes('--complet')){
  const {buildWorkshop}=await import('../controle-tenues/atelier.mjs');
  await buildWorkshop(workshop,resolve(out,'Atelier.html'));
  for(const [src,dest] of [
    ['accueil.html.in','Ouvrir.html'],['selection.mp4','Selection.mp4'],
    ['tenues.jpg'],['Progression.html'],['Cadrage.xlsx'],['Suite.xlsx'],['suite.csv'],
    ['../registre/CQC-Animations-20261214.xlsx','CQC-Animations-Escale.xlsx'],
    ['../registre/commandes-escale.csv','commandes-escale.csv']
  ])await copyFile(new URL(src,import.meta.url),resolve(out,dest||src));
}
