/* CQC · Terminologie partagée par le Versus et le lecteur des techniques. */
(function(root){
  'use strict';
  const phases={
    prepare:'Préparation',contact:'Contact',move:'Déplacement',settle:'Stabilisation',
    engage:'Engagement',rest:'Repos',brace:'Appui',deploy:'Déploiement',
    disperse:'Dispersion',support:'Soutien',guard:'Garde',
    advance:'Progression',aim:'Mise en joue',approach:'Approche',arc:'Arc',arm:'Armement',
    bait:'Appât',barrage:'Barrage',blast:'Explosion',chain:'Enchaînement',charge:'Charge',
    clear:'Dégagement',confirm:'Confirmation',core:'Cœur',costlock:'Blocage du coût',
    counter:'Contre',crosscut:'Coupe croisée',crush:'Écrasement',dash:'Ruée',deal:'Distribution',
    disable:'Neutralisation',disarm:'Désarmement',discard:'Défausse',distort:'Distorsion',
    drop:'Chute',embers:'Braises',extract:'Extraction',fade:'Disparition',fall:'Chute',
    flank:'Débordement',focus:'Concentration',fracture:'Rupture',freeze:'Gel',
    grapple:'Saisie',howl:'Hurlement',ignite:'Allumage',impact:'Impact',inferno:'Embrasement',
    jam:'Brouillage',lift:'Levée',lock:'Verrouillage',lure:'Leurre',mark:'Repérage',
    mist:'Brume',orbit:'Orbite',overload:'Surcharge',place:'Placement',plant:'Pose',
    pose:'Posture',pounce:'Bond',release:'Relâche',repair:'Réparation',restrain:'Immobilisation',
    retreat:'Décrochage',scan:'Analyse',secure:'Sécurisation',shatter:'Éclatement',
    sheath:'Retour au fourreau',shot:'Tir',shutdown:'Arrêt',stalk:'Traque',steady:'Stabilisation',
    stun:'Étourdissement',sweep:'Balayage',takedown:'Mise au sol',throw:'Projection',
    trigger:'Déclenchement',volley:'Salve'
  };
  const roles={
    ballistic:'Armes à feu',beast:'Instinct',blade:'Lame',capture:'Capture',card:'Cartes',
    cold:'Froid',cqc:'Corps à corps',electric:'Électricité',explosive:'Explosifs',
    fire:'Feu',mechanical:'Mécanique',psychic:'Psychisme',sniper:'Précision',tactical:'Tactique',
    trap:'Pièges',stylized:'Stylisé',simulation:'Simulation',nonlethal:'Non létal'
  };
  const get=(map,key)=>Object.hasOwn(map,key)?map[key]:String(key||'');
  root.CQC_LEGENDE_FIN=Object.freeze({phase:key=>get(phases,key),family:key=>get(roles,key)});
})(globalThis);
