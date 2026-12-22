/* Toutes les données et réglages d'équilibrage du jeu. Durées en millisecondes. */
const SEC = 1000, MIN = 60 * SEC, HEURE = 60 * MIN;

const ELEMENTS = { terre: 'Terre', feu: 'Feu', eau: 'Eau', agilite: 'Agilité' };
const STATS = {
  terre: { n: 'Terre', c: '#e0a35c' }, feu: { n: 'Feu', c: '#ff8f5a' }, eau: { n: 'Eau', c: '#8fdcff' }, agilite: { n: 'Agilité', c: '#ffe066' },
  vie: { n: 'Vitalité', c: '#ff9a9a' }, precision: { n: 'Précision', c: '#9df0b8' }, critique: { n: 'Critique', c: '#f0b3ff', u: ' %' },
  rTerre: { n: 'Résistance terre', c: '#e0a35c', u: ' %' }, rFeu: { n: 'Résistance feu', c: '#ff8f5a', u: ' %' },
  rEau: { n: 'Résistance eau', c: '#8fdcff', u: ' %' }, rAgilite: { n: 'Résistance air', c: '#ffe066', u: ' %' },
  butin: { n: 'Butin', c: '#ffd98a', u: ' %' },
};
const RES = { terre: 'rTerre', feu: 'rFeu', eau: 'rEau', agilite: 'rAgilite' };
const famille = (s) => (ELEMENTS[s] ? 'elem' : s[0] === 'r' ? 'res' : s);

/* Chaque emplacement favorise certaines statistiques. */
const SLOTS = {
  arme: { n: 'Arme', metal: 6, mat: 4, p: { elem: 2, vie: 0.3, res: 0, precision: 0.6, critique: 1.4, butin: 0 } },
  heaume: { n: 'Heaume', metal: 4, mat: 3, p: { elem: 0.6, vie: 1, res: 1.2, precision: 1.4, critique: 0.6, butin: 0.8 } },
  armure: { n: 'Armure', metal: 8, mat: 5, p: { elem: 0.4, vie: 2, res: 1.6, precision: 0.4, critique: 0, butin: 0 } },
  bottes: { n: 'Bottes', metal: 4, mat: 3, p: { elem: 0.6, vie: 0.8, res: 1, precision: 1.4, critique: 0.6, butin: 1.6 } },
  anneau: { n: 'Anneau', metal: 3, mat: 6, p: { elem: 1.2, vie: 0.6, res: 0.8, precision: 0.8, critique: 1.6, butin: 1.6 } },
};
/* Une classe ne porte qu'un type d'arme. forge: false = la forge ne sait pas le faire, il faut l'acheter. */
const ARMES_TYPES = {
  epee: { n: 'Épée', pluriel: 'des épées', forge: true }, marteau: { n: 'Marteau', pluriel: 'des marteaux', forge: true },
  lance: { n: 'Lance', pluriel: 'des lances', forge: true }, arc: { n: 'Arc', pluriel: 'des arcs', forge: false },
};
const CLASSES = {
  guerrier: { arme: 'marteau', passif: '+15 % de vitalité', fx: (t) => { t.vie *= 1.15; } },
  archer: { arme: 'arc', passif: '+10 en précision', fx: (t) => { t.precision += 10; } },
  lancier: { arme: 'lance', passif: '+5 % à toutes les résistances', fx: (t) => { ['rTerre', 'rFeu', 'rEau', 'rAgilite'].forEach((r) => { t[r] += 5; }); } },
  duelliste: { arme: 'epee', passif: '+8 % de critique', fx: (t) => { t.critique += 8; } },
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
  { n: "de l'ossuaire", metal: 'acier', mat: 1, col: ['#efe6cf', '#b3a583'], s: { feu: 9, vie: 14, rEau: 5 } },
  { n: 'de la meute', metal: 'acier', mat: 2, col: ['#8fd3e2', '#4f8ea6'], s: { eau: 13, vie: 20, precision: 7, rAgilite: 5 } },
  { n: 'de soie', metal: 'acier', mat: 3, col: ['#a273b8', '#69447e'], s: { agilite: 19, vie: 29, precision: 11, rEau: 7 } },
  { n: 'des spectres', metal: 'mithril', mat: 4, col: ['#a5f0dc', '#4fae9d'], s: { feu: 27, vie: 41, critique: 6, rTerre: 8 } },
  { n: 'du titan', metal: 'mithril', mat: 5, col: ['#a99a94', '#6d5c58'], s: { eau: 39, vie: 62, rFeu: 9, precision: 9 } },
  { n: 'de braise', metal: 'adamant', mat: 6, col: ['#ff8a48', '#c2432a'], s: { agilite: 56, vie: 80, rFeu: 10, precision: 14, critique: 7 } },
  { n: 'du dragon', metal: 'adamant', mat: 7, col: ['#5fc48f', '#2c7d57'], s: { terre: 70, feu: 70, eau: 70, agilite: 70, vie: 125, rTerre: 8, rFeu: 8, rEau: 8, rAgilite: 8, precision: 15, critique: 8, butin: 4 } },
];
const BONUS_SET = 0.5; /* par pièce au-delà de la première */

/* Qualité tirée au sort à la fin de la forge. jets : fourchette des statistiques. poids : chance de départ.
   La maîtrise de la forge déplace les chances vers le bas du tableau. */
const QUALITES = [
  { n: 'grossière', c: '#b9c4c2', poids: 40, jets: [0, 0.3] },
  { n: 'correcte', c: '#f4fbf4', poids: 40, jets: [0.25, 0.55] },
  { n: 'fine', c: '#9df0b8', poids: 16, jets: [0.5, 0.78] },
  { n: 'superbe', c: '#8fdcff', poids: 3.5, jets: [0.75, 0.95] },
  { n: "chef-d'œuvre", c: '#ffd95a', poids: 0.5, jets: [0.93, 1] },
];
const MAITRISE = { outils: 11, enclume: 4, foyer: 12 };
const MAITRISE_MARCHAND = 45;

const MATS = ['queues de rat', 'os anciens', 'fourrures de loup', 'soies noires', 'ectoplasmes', 'cœurs de pierre', 'braises vives', 'écailles de dragon'];

/* tues : monstres tués par victoire, pour le codex. */
/* faibleBoss : élément que craint le boss, souvent différent de celui des monstres. */
/* faible / resiste : éléments du monstre. att : son attaque. seuils : statistiques indispensables (moyenne de l'équipe). */
const DONJONS = [
  { n: 'La cave aux rats', mob: 'rat', tues: 5, nom: 'Rat', boss: 'le Roi des rats', dur: 30 * SEC, niv: 1, faible: 'feu', faibleBoss: 'feu', resiste: null, att: 'terre', seuils: {}, xp: 4, or: 5, metal: { fer: 4 }, mat: 3, plan: 0.22 },
  { n: 'La crypte oubliée', mob: 'os', tues: 8, nom: 'Squelette', boss: "le Seigneur d'os", dur: 2 * MIN, niv: 5, faible: 'terre', faibleBoss: 'terre', resiste: 'eau', att: 'eau', seuils: { vie: 60 }, xp: 16, or: 24, metal: { fer: 5, acier: 4 }, mat: 3, plan: 0.17 },
  { n: 'Le bois aux loups', mob: 'loup', tues: 12, nom: 'Loup des brumes', boss: 'la Mère de la meute', dur: 6 * MIN, niv: 10, faible: 'feu', faibleBoss: 'terre', resiste: 'eau', att: 'eau', seuils: { rEau: 24 }, xp: 60, or: 85, metal: { acier: 7 }, mat: 4, plan: 0.2 },
  { n: 'Le nid de soie', mob: 'araignee', tues: 20, nom: 'Araignée', boss: 'la Tisseuse', dur: 18 * MIN, niv: 16, faible: 'eau', faibleBoss: 'feu', resiste: 'terre', att: 'agilite', seuils: { precision: 38, rAgilite: 24 }, xp: 210, or: 300, metal: { acier: 12 }, mat: 6, plan: 0.3 },
  { n: 'La tour hantée', mob: 'spectre', tues: 35, nom: 'Spectre', boss: 'la Dame blanche', dur: 45 * MIN, niv: 23, faible: 'agilite', faibleBoss: 'feu', resiste: 'terre', att: 'eau', seuils: { precision: 60, rEau: 35 }, xp: 620, or: 850, metal: { acier: 14, mithril: 9 }, mat: 9, plan: 0.4 },
  { n: 'La mine aux golems', mob: 'golem', tues: 60, nom: 'Golem', boss: 'le Titan de pierre', dur: 2 * HEURE, niv: 31, faible: 'feu', faibleBoss: 'eau', resiste: 'agilite', att: 'terre', seuils: { critique: 35, rTerre: 42 }, xp: 2000, or: 2700, metal: { mithril: 20 }, mat: 14, plan: 0.6 },
  { n: 'La forge du volcan', mob: 'salamandre', tues: 90, nom: 'Salamandre', boss: 'la Reine de braise', dur: 4 * HEURE, niv: 40, faible: 'eau', faibleBoss: 'terre', resiste: 'feu', att: 'feu', seuils: { rFeu: 50, precision: 54 }, xp: 5200, or: 7000, metal: { mithril: 20, adamant: 16 }, mat: 20, plan: 0.75 },
  { n: "L'antre de Cendregueule", mob: 'dragon', tues: 120, nom: 'Dragonnet', boss: 'Cendregueule', dur: 8 * HEURE, niv: 50, faible: 'agilite', faibleBoss: 'eau', resiste: 'feu', att: 'feu', seuils: { rFeu: 58, precision: 84, critique: 42 }, xp: 14000, or: 20000, metal: { adamant: 40 }, mat: 30, plan: 0.9 },
];
/* Points de vie et attaque des donjons, calculés par "node test/calibrer.js". */
const FORCE = [{ pv: 24, att: 64 }, { pv: 113, att: 442 }, { pv: 368, att: 1086 }, { pv: 570, att: 1675 }, { pv: 792, att: 3067 }, { pv: 1722, att: 5172 }, { pv: 1835, att: 9467 }, { pv: 3571, att: 15697 }];

const MENACE_MAX = 4;
const EQUIPE_MAX = 3, FILE_MAX = 6, ENCHAINE_MAX = 12 * HEURE;
const PTS_NIVEAU = 3, PLUS_BASE = 2, PLUS_EFFET = 0.07;
/* Ce que donne un point de caractéristique. */
const POINT = { vie: 4, terre: 1, feu: 1, eau: 1, agilite: 1, precision: 0.5, critique: 0.25 };

/* Codex : ce que chaque palier de monstres tués débloque. "info" révèle, les autres sont des bonus permanents contre ces monstres. */
const PALIERS = [
  { n: 100, id: 'faible', t: 'Faiblesse des monstres' },
  { n: 250, id: 'boss', t: 'Faiblesse du boss et résistance' },
  { n: 500, degats: 0.1, t: '+10 % de dégâts contre eux' },
  { n: 2000, butin: 0.15, t: '+15 % de butin sur eux' },
  { n: 5000, degats: 0.1, t: '+10 % de dégâts en plus' },
];
const CONNUS_DEPART = [0]; /* la guilde connaît déjà bien les rats */

const HEROS = [
  { n: 'Brune', job: 'guerrière', classe: 'guerrier', el: 'terre', cheveux: '#8a2f1c', habit: ['#d8842c', '#a35a1c'], longs: 1 },
  { n: 'Éloi', job: 'archer', classe: 'archer', el: 'feu', cheveux: '#e8c55a', habit: ['#4f9e5c', '#2f6b45'] },
  { n: 'Odile', job: 'lancière', classe: 'lancier', el: 'eau', cheveux: '#dfe6ee', habit: ['#4d7fc4', '#30528c'], longs: 1 },
  { n: 'Sacha', job: 'duelliste', classe: 'duelliste', el: 'agilite', cheveux: '#2c2238', habit: ['#b83a4b', '#7c2338'] },
  { n: 'Tancrède', job: 'guerrier', classe: 'guerrier', el: 'feu', cheveux: '#5a3a22', habit: ['#8d8f9c', '#5b5d6b'], barbe: 1 },
  { n: 'Maëlle', job: 'duelliste', classe: 'duelliste', el: 'agilite', cheveux: '#c2527e', habit: ['#7a5bb0', '#4c3780'], longs: 1 },
];
HEROS.forEach((h) => { h.arme = CLASSES[h.classe].arme; });
const AFFINITE = 1.25, PART_BOSS = 0.4; /* part du combat passée contre le boss */

/* ---------- Boutique ---------- */
/* Prix d'achat à l'unité : volontairement bien plus cher que d'aller chercher le butin. */
const PRIX = { fer: 6, acier: 35, mithril: 400, adamant: 1500, mat0: 8, mat1: 30, mat2: 90, mat3: 200, mat4: 400, mat5: 800, mat6: 1500, mat7: 3000 };
const REVENTE = 0.1;
/* Prix d'un arc par panoplie. Sert aussi de base à la revente des équipements. */
const PRIX_ARC = [25, 120, 500, 1300, 4000, 10000, 28000, 70000, 120000];
const REVENTE_OBJET = 0.08, ARRIVAGE = 4 * HEURE;

const geo = (a, r) => (l) => ({ or: Math.round(a * r ** l) });
const AMELIOS = {
  foyer: { g: 'forge', n: 'Foyer', max: 3, fx: (l) => `Meilleur métal : ${MK[l]}. Maîtrise +${MAITRISE.foyer} par niveau au-dessus du métal forgé`, cout: (l) => [{ or: 200, fer: 60 }, { or: 5000, acier: 180 }, { or: 45000, mithril: 160 }][l] },
  enclume: { g: 'forge', n: 'Enclume', max: 10, fx: (l) => `Temps de forge : ${Math.round(100 * 0.88 ** l)} %. Maîtrise +${MAITRISE.enclume * l}`, cout: geo(40, 2.1) },
  outils: { g: 'forge', n: 'Outils', max: 8, fx: (l) => `Maîtrise +${MAITRISE.outils * l}`, cout: geo(80, 2.3) },
  dortoir: { g: 'guilde', n: 'Dortoir', max: 4, fx: (l) => `${2 + l} aventuriers`, cout: (l) => [{ or: 60 }, { or: 2500 }, { or: 14000 }, { or: 60000 }][l] },
  cartes: { g: 'guilde', n: 'Salle des cartes', max: 1, fx: (l) => `Expéditions en même temps : ${1 + l}`, cout: () => ({ or: 1500, fer: 150 }) },
  terrain: { g: 'guilde', n: "Terrain d'entraînement", max: 10, fx: (l) => `Expérience : +${10 * l} %`, cout: geo(60, 2.1) },
  comptoir: { g: 'guilde', n: 'Comptoir', max: 10, fx: (l) => `Or des donjons : +${10 * l} %`, cout: geo(70, 2.1) },
  biblio: { g: 'guilde', n: 'Bibliothèque', max: 8, fx: (l) => `Chance de trouver un plan : +${10 * l} %`, cout: geo(120, 2.3) },
};
