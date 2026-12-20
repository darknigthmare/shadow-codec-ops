import assert from 'node:assert/strict';

// Group the appearances by purpose, keeping the original sheet numbers.
// The fourth value of each pose becomes its zero-based index in the catalogue.
const themes=[
  ['Archives','Camp de base','p18_survive_dite_camp_de_base','#facb85',[
    [945,'Femme · TGS 2017','walk',1],[946,'Homme · TGS 2017','guard',1],
    [941,'Raiden · MGS4','attack',1],[955,'Béret Ocelot','crouch',-1],
    [956,'Béret et cagoule','walk',-1]]],
  ['Peintures','Zone de poussière','p18_survive_dite_zone_de_poussiere','#a6d9cd',[
    [947,'Noir','guard',1],[948,'Oyama','walk',1],[949,'Splitter','attack',1],
    [950,'Woodland','crouch',-1],[951,'Peinture zombie','guard',-1],[952,'Vert','attack',-1]]],
  ['Équipement','Terres désolées','dite','#a7dcef',[
    [942,'Casquette crocodile','attack',1],[957,'Lunettes de pilote','crouch',1],
    [943,'Casque Cyborg Ninja','guard',1],[960,'Masque de ski','attack',-1],[961,'Tuba','walk',-1]]],
  ['Invités','Fosse de cristaux','dite_crystal_pit','#e3a9d0',[
    [939,'Boxman · Diamond Dogs','walk',1],[944,'Divine Equine','guard',1],[958,'Pyramid Head','attack',1],
    [959,'Ricky','walk',-1],[962,'Stogie Bear','crouch',-1],[964,'Visitor','guard',-1]]],
  ['Créations','Camp de base','p18_survive_dite_camp_de_base','#bbdc88',[
    [940,'Châssis','guard',1],[953,'Furry','attack',1],[954,'Metal Gear','walk',1],
    [963,'Smoking','attack',-1],[965,'Zombie · Décomposition','guard',-1]]]
];
const ordinals=themes.flatMap(theme=>theme[4].map(([n])=>n));
assert.deepEqual(ordinals.sort((a,b)=>a-b),Array.from({length:27},(_,i)=>939+i));
export const groups=themes.map(([family,place,stage,color,looks])=>[
  'CAPTAIN','Survive',place,stage,color,
  looks.map(([n,label,action,direction])=>[label,action,direction,n-939]),family
]);

// These are the only two left-facing sheets in Bastion, including their rests.
export const leftFacing=['official--tgs2017-female','official--tgs2017-male'];
export const stages=[];
for(const [,,,stage,,looks] of groups)for(const [,,,index] of looks)stages[index]=stage;
