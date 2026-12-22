/* Toutes les données et réglages d'équilibrage du jeu. Durées en millisecondes. */
const SEC = 1000, MIN = 60 * SEC, HEURE = 60 * MIN;

const ELEMENTS = { terre: 'Terre', feu: 'Feu', givre: 'Givre', foudre: 'Foudre' };
const STATS = {
  terre: { n: 'Terre', c: '#e0a35c' }, feu: { n: 'Feu', c: '#ff8f5a' }, givre: { n: 'Givre', c: '#8fdcff' }, foudre: { n: 'Foudre', c: '#ffe066' },
  vie: { n: 'Vitalité', c: '#ff9a9a' }, precision: { n: 'Précision', c: '#9df0b8' }, critique: { n: 'Critique', c: '#f0b3ff', u: ' %' },
  rTerre: { n: 'Résistance terre', c: '#e0a35c', u: ' %' }, rFeu: { n: 'Résistance feu', c: '#ff8f5a', u: ' %' },
  rGivre: { n: 'Résistance givre', c: '#8fdcff', u: ' %' }, rFoudre: { n: 'Résistance foudre', c: '#ffe066', u: ' %' },
  butin: { n: 'Butin', c: '#ffd98a', u: ' %' },
};
const RES = { terre: 'rTerre', feu: 'rFeu', givre: 'rGivre', foudre: 'rFoudre' };
const famille = (s) => (ELEMENTS[s] ? 'elem' : s[0] === 'r' ? 'res' : s);

/* Chaque emplacement favorise certaines statistiques. */
const SLOTS = {
  arme: { n: 'Arme', metal: 6, mat: 4, p: { elem: 2, vie: 0.3, res: 0, precision: 0.6, critique: 1.4, butin: 0 } },
  heaume: { n: 'Heaume', metal: 4, mat: 3, p: { elem: 0.6, vie: 1, res: 1.2, precision: 1.4, critique: 0.6, butin: 0.8 } },
  armure: { n: 'Armure', metal: 8, mat: 5, p: { elem: 0.4, vie: 2, res: 1.6, precision: 0.4, critique: 0, butin: 0 } },
  bottes: { n: 'Bottes', metal: 4, mat: 3, p: { elem: 0.6, vie: 0.8, res: 1, precision: 1.4, critique: 0.6, butin: 1.6 } },
  anneau: { n: 'Anneau', metal: 3, mat: 6, p: { elem: 1.2, vie: 0.6, res: 0.8, precision: 0.8, critique: 1.6, butin: 1.6 } },
};
const METAUX = {
  fer: { n: 'fer', t: 12 * SEC, or: 3 }, acier: { n: 'acier', t: MIN, or: 14 },
  mithril: { n: 'mithril', t: 5 * MIN, or: 70 }, adamant: { n: 'adamant', t: 20 * MIN, or: 300 },
};
const MK = Object.keys(METAUX);

/* Panoplies : une par donjon, dont les plans tombent sur le boss. s = budget de statistiques par pièce. */
const SETS = [
  { n: "de l'apprenti", metal: 'fer', mat: null, col: ['#c98d5a', '#8f5c37'], s: { feu: 4, vie: 7 } },
  { n: 'du rongeur', metal: 'fer', mat: 0, col: ['#b09a8c', '#77645a'], s: { terre: 6, vie: 10, butin: 2 } },
  { n: "de l'ossuaire", metal: 'acier', mat: 1, col: ['#efe6cf', '#b3a583'], s: { feu: 9, vie: 14, rGivre: 5 } },
  { n: 'de la meute', metal: 'acier', mat: 2, col: ['#8fd3e2', '#4f8ea6'], s: { givre: 13, vie: 20, precision: 7, rFoudre: 5 } },
  { n: 'de soie', metal: 'acier', mat: 3, col: ['#a273b8', '#69447e'], s: { foudre: 19, vie: 29, precision: 11, rGivre: 7 } },
  { n: 'des spectres', metal: 'mithril', mat: 4, col: ['#a5f0dc', '#4fae9d'], s: { feu: 27, vie: 41, critique: 6, rTerre: 8 } },
  { n: 'du titan', metal: 'mithril', mat: 5, col: ['#a99a94', '#6d5c58'], s: { givre: 39, vie: 62, rFeu: 9, precision: 9 } },
  { n: 'de braise', metal: 'adamant', mat: 6, col: ['#ff8a48', '#c2432a'], s: { foudre: 56, vie: 80, rFeu: 10, precision: 14, critique: 7 } },
  { n: 'du dragon', metal: 'adamant', mat: 7, col: ['#5fc48f', '#2c7d57'], s: { terre: 70, feu: 70, givre: 70, foudre: 70, vie: 125, rTerre: 8, rFeu: 8, rGivre: 8, rFoudre: 8, precision: 15, critique: 8, butin: 4 } },
];
const BONUS_SET = 0.5; /* par pièce au-delà de la première */

const MATS = ['queues de rat', 'os anciens', 'fourrures de givre', 'soies noires', 'ectoplasmes', 'cœurs de pierre', 'braises vives', 'écailles de dragon'];

/* faible / resiste : éléments du monstre. att : son attaque. seuils : statistiques indispensables (moyenne de l'équipe). */
const DONJONS = [
  { n: 'La cave aux rats', mob: 'rat', nom: 'Rat', boss: 'le Roi des rats', dur: 30 * SEC, niv: 1, faible: 'feu', resiste: null, att: 'terre', seuils: {}, xp: 4, or: 5, metal: { fer: 4 }, mat: 3, plan: 0.22 },
  { n: 'La crypte oubliée', mob: 'os', nom: 'Squelette', boss: "le Seigneur d'os", dur: 2 * MIN, niv: 5, faible: 'terre', resiste: 'givre', att: 'givre', seuils: { vie: 60 }, xp: 16, or: 24, metal: { fer: 5, acier: 4 }, mat: 3, plan: 0.17 },
  { n: 'Le bois aux loups', mob: 'loup', nom: 'Loup de givre', boss: 'la Mère de la meute', dur: 6 * MIN, niv: 10, faible: 'feu', resiste: 'givre', att: 'givre', seuils: { rGivre: 24 }, xp: 60, or: 85, metal: { acier: 7 }, mat: 4, plan: 0.2 },
  { n: 'Le nid de soie', mob: 'araignee', nom: 'Araignée', boss: 'la Tisseuse', dur: 18 * MIN, niv: 16, faible: 'givre', resiste: 'terre', att: 'foudre', seuils: { precision: 38, rFoudre: 24 }, xp: 210, or: 300, metal: { acier: 12 }, mat: 6, plan: 0.3 },
  { n: 'La tour hantée', mob: 'spectre', nom: 'Spectre', boss: 'la Dame blanche', dur: 45 * MIN, niv: 23, faible: 'foudre', resiste: 'terre', att: 'givre', seuils: { precision: 60, rGivre: 35 }, xp: 620, or: 850, metal: { acier: 14, mithril: 9 }, mat: 9, plan: 0.4 },
  { n: 'La mine aux golems', mob: 'golem', nom: 'Golem', boss: 'le Titan de pierre', dur: 2 * HEURE, niv: 31, faible: 'feu', resiste: 'foudre', att: 'terre', seuils: { critique: 35, rTerre: 42 }, xp: 2000, or: 2700, metal: { mithril: 20 }, mat: 14, plan: 0.6 },
  { n: 'La forge du volcan', mob: 'salamandre', nom: 'Salamandre', boss: 'la Reine de braise', dur: 4 * HEURE, niv: 40, faible: 'givre', resiste: 'feu', att: 'feu', seuils: { rFeu: 50, precision: 54 }, xp: 5200, or: 7000, metal: { mithril: 20, adamant: 16 }, mat: 20, plan: 0.75 },
  { n: "L'antre de Cendregueule", mob: 'dragon', nom: 'Dragonnet', boss: 'Cendregueule', dur: 8 * HEURE, niv: 50, faible: 'foudre', resiste: 'feu', att: 'feu', seuils: { rFeu: 58, precision: 84, critique: 42 }, xp: 14000, or: 20000, metal: { adamant: 40 }, mat: 30, plan: 0.9 },
];
/* Points de vie et attaque des donjons, calculés par "node test/calibrer.js". */
const FORCE = [{ pv: 24, att: 60 }, { pv: 113, att: 414 }, { pv: 425, att: 1010 }, { pv: 658, att: 1557 }, { pv: 914, att: 2831 }, { pv: 1987, att: 4742 }, { pv: 2117, att: 8577 }, { pv: 4120, att: 14402 }];

const MENACE_MAX = 4;
const EQUIPE_MAX = 3, FILE_MAX = 6, ENCHAINE_MAX = 12 * HEURE;
const PTS_NIVEAU = 3, PLUS_BASE = 2, PLUS_EFFET = 0.07;
/* Ce que donne un point de caractéristique. */
const POINT = { vie: 4, terre: 1, feu: 1, givre: 1, foudre: 1, precision: 0.5, critique: 0.25 };

const HEROS = [
  { n: 'Brune', job: 'guerrière', el: 'terre', arme: 'marteau', cheveux: '#8a2f1c', habit: ['#d8842c', '#a35a1c'], longs: 1 },
  { n: 'Éloi', job: 'rôdeur', el: 'feu', arme: 'arc', cheveux: '#e8c55a', habit: ['#4f9e5c', '#2f6b45'] },
  { n: 'Odile', job: 'lancière', el: 'givre', arme: 'lance', cheveux: '#dfe6ee', habit: ['#4d7fc4', '#30528c'], longs: 1 },
  { n: 'Sacha', job: 'duelliste', el: 'foudre', arme: 'epee', cheveux: '#2c2238', habit: ['#b83a4b', '#7c2338'] },
  { n: 'Tancrède', job: 'garde', el: 'feu', arme: 'marteau', cheveux: '#5a3a22', habit: ['#8d8f9c', '#5b5d6b'], barbe: 1 },
  { n: 'Maëlle', job: 'bretteuse', el: 'foudre', arme: 'epee', cheveux: '#c2527e', habit: ['#7a5bb0', '#4c3780'], longs: 1 },
];
const AFFINITE = 1.25;

const geo = (a, r) => (l) => ({ or: Math.round(a * r ** l) });
const AMELIOS = {
  foyer: { g: 'forge', n: 'Foyer', max: 3, fx: (l) => `Meilleur métal : ${MK[l]}`, cout: (l) => [{ or: 200, fer: 60 }, { or: 5000, acier: 180 }, { or: 45000, mithril: 160 }][l] },
  enclume: { g: 'forge', n: 'Enclume', max: 10, fx: (l) => `Temps de forge : ${Math.round(100 * 0.88 ** l)} %`, cout: geo(40, 2.1) },
  outils: { g: 'forge', n: 'Outils', max: 8, fx: (l) => `Qualité sans frapper : ${30 + 5 * l} %`, cout: geo(80, 2.3) },
  dortoir: { g: 'guilde', n: 'Dortoir', max: 4, fx: (l) => `${2 + l} aventuriers`, cout: (l) => [{ or: 60 }, { or: 2500 }, { or: 14000 }, { or: 60000 }][l] },
  cartes: { g: 'guilde', n: 'Salle des cartes', max: 1, fx: (l) => `${1 + l} expédition${l ? 's' : ''} à la fois`, cout: () => ({ or: 8000, acier: 100 }) },
  terrain: { g: 'guilde', n: "Terrain d'entraînement", max: 10, fx: (l) => `Expérience : +${10 * l} %`, cout: geo(60, 2.1) },
  comptoir: { g: 'guilde', n: 'Comptoir', max: 10, fx: (l) => `Or des donjons : +${10 * l} %`, cout: geo(70, 2.1) },
  biblio: { g: 'guilde', n: 'Bibliothèque', max: 8, fx: (l) => `Chance de trouver un plan : +${10 * l} %`, cout: geo(120, 2.3) },
};
