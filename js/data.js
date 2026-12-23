/* Toutes les données et réglages d'équilibrage du jeu. Durées en millisecondes. */
const SEC = 1000, MIN = 60 * SEC, HEURE = 60 * MIN;

const ELEMENTS = { terre: 'Terre', feu: 'Feu', eau: 'Eau', agilite: 'Agilité' };
const STATS = {
  terre: { n: 'Terre', c: '#ebbb6c' }, feu: { n: 'Feu', c: '#ffab80' }, eau: { n: 'Eau', c: '#8fdcff' }, agilite: { n: 'Agilité', c: '#ffe066' },
  vie: { n: 'Vitalité', c: '#ffb3c0' }, precision: { n: 'Précision', c: '#9df0b8' }, critique: { n: 'Critique', c: '#f0b3ff', u: ' %' },
  rTerre: { n: 'Résistance terre', c: '#ebbb6c', u: ' %' }, rFeu: { n: 'Résistance feu', c: '#ffab80', u: ' %' },
  rEau: { n: 'Résistance eau', c: '#8fdcff', u: ' %' }, rAgilite: { n: 'Résistance agilité', c: '#ffe066', u: ' %' },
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
  amulette: { n: 'Amulette', metal: 3, mat: 4, p: { elem: 1.1, vie: 0.9, res: 0.8, precision: 1, critique: 1.4, butin: 1.8 } },
  ceinture: { n: 'Ceinture', metal: 4, mat: 4, p: { elem: 0.6, vie: 1.3, res: 1.2, precision: 0.8, critique: 0.6, butin: 1.6 } },
};
const GRANDE = ['arme', 'heaume', 'armure', 'bottes', 'anneau']; /* pièces d'une grande panoplie */
/* Une classe ne porte qu'un type d'arme. forge: false = la forge ne sait pas le faire, il faut l'acheter. p : s'ajoute au poids de l'emplacement. */
const ARMES_TYPES = {
  epee: { n: 'Épée', pluriel: 'des épées', forge: true, p: { elem: 0.1, critique: 0.5 } }, marteau: { n: 'Marteau', pluriel: 'des marteaux', forge: true, p: { vie: 0.5 } },
  lance: { n: 'Lance', pluriel: 'des lances', forge: true, p: { vie: 0.25, precision: 0.5 } }, hache: { n: 'Hache', pluriel: 'des haches', forge: true, p: { elem: 0.3 } },
  dague: { n: 'Dague', pluriel: 'des dagues', forge: true, p: { elem: 0.1, critique: 0.25, precision: 0.25 } }, masse: { n: 'Masse', pluriel: 'des masses', forge: true, p: { vie: 0.3, elem: 0.1 } },
  arc: { n: 'Arc', pluriel: 'des arcs', forge: false, p: { elem: 0.2, precision: 0.4 } }, baton: { n: 'Bâton', pluriel: 'des bâtons', forge: false, p: { elem: 0.2, critique: 0.2 } },
};
/* Façon choisie à l'enclume. p : s'ajoute au poids de l'emplacement, en plus ou en moins, sans jamais créer de ligne. */
const FACONS = {
  equilibree: { n: 'équilibrée', p: {} },
  tranchante: { n: 'tranchante', p: { elem: 0.2, vie: -0.25 } },
  massive: { n: 'massive', p: { vie: 0.25, elem: -0.25 } },
  gardienne: { n: 'gardienne', p: { res: 0.15, elem: -0.25 } },
  precise: { n: 'précise', p: { precision: 0.35, critique: 0.35, vie: -0.25 } },
  fureteuse: { n: 'fureteuse', p: { butin: 0.6, vie: -0.25 } },
};
const FACONS_DES = 3, FACON_MARCHAND = 0.5; /* donjons ouverts pour choisir une façon ; chance qu'une arme de la boutique en ait une */
/* n : [masculin, féminin]. fx : passif sur les statistiques. degats : multiplicateur. equipe : bonus de vitalité donné à toute l'équipe. */
const CLASSES = {
  guerrier: { n: ['guerrier', 'guerrière'], arme: 'marteau', passif: '+15 % de vitalité', fx: (t) => { t.vie *= 1.15; } },
  archer: { n: ['archer', 'archère'], arme: 'arc', passif: '+10 en précision, puis +1 % de critique par tranche de 12 en précision', fx: (t) => { t.precision += 10; t.critique += Math.floor(Math.round(t.precision) / 12); } },
  lancier: { n: ['lancier', 'lancière'], arme: 'lance', passif: '+5 % à toutes les résistances', fx: (t) => { Object.values(RES).forEach((r) => { t[r] += 5; }); } },
  duelliste: { n: ['duelliste', 'duelliste'], arme: 'epee', passif: '+8 % de critique', fx: (t) => { t.critique += 8; } },
  mage: { n: ['mage', 'mage'], arme: 'baton', coiffe: 'chapeau', passif: '+15 % dans les quatre éléments', fx: (t) => { Object.keys(ELEMENTS).forEach((e) => { t[e] *= 1.15; }); } },
  voleur: { n: ['voleur', 'voleuse'], arme: 'dague', coiffe: 'capuche', passif: '+25 % de butin', fx: (t) => { t.butin += 25; } },
  pretre: { n: ['prêtre', 'prêtresse'], arme: 'masse', passif: "+8 % de vitalité pour toute l'équipe", equipe: 0.08, fx: () => {} },
  berserker: { n: ['berserker', 'berserker'], arme: 'hache', passif: '+20 % de dégâts, -10 % de vitalité', degats: 1.2, fx: (t) => { t.vie *= 0.9; } },
};
/* Talents des recrues. rang : rareté. */
const TALENTS = {
  aucun: { n: 'Sans talent particulier', rang: 0 },
  robuste: { n: 'Robuste : +8 % de vitalité', rang: 1, fx: (t) => { t.vie *= 1.08; } },
  oeil: { n: 'Œil vif : +8 en précision et +3 % de critique', rang: 1, fx: (t) => { t.precision += 8; t.critique += 3; } },
  chance: { n: 'Chance : +12 % de butin', rang: 1, fx: (t) => { t.butin += 12; } },
  sang: { n: 'Sang chaud : +5 % de critique', rang: 1, fx: (t) => { t.critique += 5; } },
  studieux: { n: "Esprit studieux : +20 % d'expérience", rang: 1, xp: 0.2 },
  prodige: { n: "Prodige : +10 % de dégâts et +20 % d'expérience", rang: 2, degats: 1.1, xp: 0.2 },
  heros: { n: 'Âme de héros : +12 % de dégâts et de vitalité', rang: 3, degats: 1.12, fx: (t) => { t.vie *= 1.12; } },
};
const METAUX = {
  fer: { n: 'fer', t: 12 * SEC, or: 3 }, acier: { n: 'acier', t: MIN, or: 14 },
  mithril: { n: 'mithril', t: 5 * MIN, or: 70 }, adamant: { n: 'adamant', t: 20 * MIN, or: 300 },
  orichalque: { n: 'orichalque', t: 45 * MIN, or: 900 },
};
const MK = Object.keys(METAUX);

/* Panoplies : une par donjon, dont les plans tombent sur le boss. s = budget de statistiques par pièce. */
const SETS = [
  { n: "de l'apprenti", metal: 'fer', mat: null, col: ['#c98d5a', '#8f5c37'], s: { feu: 4, vie: 7 } },
  { n: 'du rongeur', metal: 'fer', mat: 0, col: ['#d99a96', '#96605f'], s: { terre: 6, vie: 10, butin: 2 } },
  { n: 'du gobelin', metal: 'fer', mat: 1, col: ['#8fbf5a', '#5a8036'], s: { terre: 7.5, vie: 12, precision: 3 } },
  { n: "de l'ossuaire", metal: 'acier', mat: 2, col: ['#efe6cf', '#b3a583'], s: { feu: 9, vie: 14, rEau: 5 } },
  { n: 'de gelée', metal: 'acier', mat: 3, col: ['#7ff0c0', '#3e9c74'], s: { feu: 11, vie: 17, rEau: 6, critique: 3 } },
  { n: 'de la meute', metal: 'acier', mat: 4, col: ['#8fd3e2', '#4f8ea6'], s: { eau: 13, vie: 20, precision: 7, rAgilite: 5 } },
  { n: 'de soie', metal: 'acier', mat: 5, col: ['#a273b8', '#69447e'], s: { agilite: 19, vie: 29, precision: 11, rEau: 7 } },
  { n: 'de la horde', metal: 'acier', mat: 6, col: ['#3f6e46', '#23452c'], s: { agilite: 23, vie: 36, precision: 12, rEau: 8, critique: 3 } },
  { n: 'des spectres', metal: 'mithril', mat: 7, col: ['#a5f0dc', '#4fae9d'], s: { feu: 27, vie: 41, critique: 6, rTerre: 8 } },
  { n: 'des marées', metal: 'mithril', mat: 8, col: ['#4f9fd8', '#2f659c'], s: { eau: 33, vie: 51, critique: 7, rTerre: 9 } },
  { n: 'du titan', metal: 'mithril', mat: 9, col: ['#8a8650', '#545130'], s: { eau: 39, vie: 62, rFeu: 9, precision: 9 } },
  { n: 'de la nuit', metal: 'mithril', mat: 10, col: ['#6b4a9c', '#40296b'], s: { eau: 47, vie: 71, rFeu: 9, precision: 11, butin: 4 } },
  { n: 'de braise', metal: 'adamant', mat: 11, col: ['#ff8a48', '#c2432a'], s: { agilite: 56, vie: 80, rFeu: 10, precision: 14, critique: 7 } },
  { n: 'des sables', metal: 'adamant', mat: 12, col: ['#f0d08a', '#b8904a'], s: { agilite: 66, vie: 98, rFeu: 10, precision: 15, critique: 7 } },
  { n: 'du dragon', metal: 'adamant', mat: 13, col: ['#1f9d57', '#0e5a36'], s: { terre: 78, feu: 78, eau: 78, agilite: 78, vie: 130, rTerre: 8, rFeu: 8, rEau: 9, rAgilite: 8, precision: 15, critique: 8, butin: 4 } },
  { n: 'du regard', metal: 'orichalque', mat: 14, col: ['#ff6a8a', '#a8304f'], s: { terre: 108, vie: 165, rAgilite: 10, precision: 18, critique: 8 } },
  { n: 'du néant', metal: 'orichalque', mat: 15, col: ['#2f2a48', '#15112a', '#ff4fd8'], s: { terre: 125, feu: 125, eau: 125, agilite: 125, vie: 210, rTerre: 10, rFeu: 10, rEau: 10, rAgilite: 10, precision: 20, critique: 9, butin: 6 } },
];
SETS.forEach((s, i) => { s.rang = i; s.slots = GRANDE; s.don = i - 1; });
const GRANDES = SETS.length;
/* Petites panoplies : 3 ou 4 pièces, une par donjon, laissées par les monstres. Elles seules ont une amulette et une ceinture,
   donc on les mélange aux grandes. [nom, pièces en plus, statistiques, couleurs, matériaux communs] */
[
  ['du vagabond', ['bottes'], { vie: 9, butin: 3 }, ['#a98a5c', '#75603f'], [16, 17]],
  ['du chapardeur', ['bottes'], { agilite: 6, butin: 4 }, ['#8f5f86', '#5b3956'], [16, 17]],
  ['du fossoyeur', ['anneau'], { terre: 7, vie: 10, critique: 3 }, ['#8a7f9c', '#5a5168'], [18, 17]],
  ['de vase', ['bottes'], { vie: 14, rEau: 5, rTerre: 5 }, ['#66702e', '#3c4219'], [19, 17]],
  ['du trappeur', ['heaume', 'bottes'], { feu: 10, terre: 10, precision: 6 }, ['#875028', '#523014'], [16, 19]],
  ["de l'œil noir", ['anneau'], { precision: 11, critique: 6, eau: 11 }, ['#5a4a78', '#372c4c'], [18, 19]],
  ['du brise-crâne', ['heaume', 'anneau'], { terre: 18, vie: 28, critique: 6 }, ['#7c2c34', '#4a161e'], [16, 18]],
  ["de l'éther", ['armure'], { vie: 26, rTerre: 6, rFeu: 6, rEau: 6, rAgilite: 6 }, ['#c5e8f0', '#86aebc'], [18, 19]],
  ['de corail', ['heaume', 'anneau'], { eau: 26, feu: 26, rTerre: 7 }, ['#ff8a80', '#c2524c'], [19, 18]],
  ['de granit', ['armure', 'bottes'], { vie: 58, rTerre: 9, rAgilite: 9 }, ['#9ba0aa', '#666a75'], [17, 16]],
  ['du sang', ['anneau'], { feu: 40, vie: 58, critique: 8 }, ['#c22f45', '#7d1a2c'], [18, 16]],
  ['du phénix', ['heaume', 'armure'], { feu: 48, rFeu: 10, butin: 6 }, ['#ffb347', '#d9622a'], [17, 18]],
  ['du scarabée', ['bottes', 'anneau'], { precision: 16, butin: 8, eau: 48, vie: 70 }, ['#3fa7a0', '#23706c'], [18, 19]],
  ['du hurlement', ['heaume'], { terre: 60, feu: 60, eau: 60, agilite: 60, critique: 9 }, ['#d85a8a', '#94335a'], [16, 18]],
  ['des étoiles', ['anneau', 'heaume'], { terre: 78, feu: 78, eau: 78, agilite: 78, precision: 19, critique: 9 }, ['#3f58c8', '#26357f', '#ffe98a'], [18, 19]],
  ["de l'éternité", ['armure', 'bottes'], { vie: 215, rTerre: 11, rFeu: 11, rEau: 11, rAgilite: 11, precision: 14 }, ['#e6e0ff', '#a59ad0'], [18, 16]],
].forEach(([n, plus, s, col, communs], d) => SETS.push({ n, col, s, communs, petite: true, don: d, rang: d + 1, metal: SETS[d + 1].metal, mat: d, slots: [...plus, 'amulette', 'ceinture'] }));
/* Bonus de panoplie selon le nombre de pièces portées, en part du budget d'une pièce. */
const BONUS_GRANDE = [0, 0, 0.7, 1.3, 1.95, 2], BONUS_PETITE = [0, 0, 0.7, 2, 2.7];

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

const MATS = ['queues de rat', 'dents de gobelin', 'os anciens', 'gelées épaisses', 'fourrures de loup', 'soies noires', "défenses d'orc", 'ectoplasmes', 'perles troubles', 'cœurs de pierre', 'ailes de nuit', 'braises vives', 'bandelettes sacrées', 'écailles de dragon', 'larmes d\'abysse', 'éclats du néant',
  'cuirs tannés', 'charbons ardents', 'étoffes', 'résines', 'gemmes brutes', 'poudres runiques', 'cristaux purs', "éclats d'étoile", 'cœurs anciens'];
/* Les mêmes au singulier, pour « 1 gemme brute ». */
const MATS_UN = ['queue de rat', 'dent de gobelin', 'os ancien', 'gelée épaisse', 'fourrure de loup', 'soie noire', "défense d'orc", 'ectoplasme', 'perle trouble', 'cœur de pierre', 'aile de nuit', 'braise vive', 'bandelette sacrée', 'écaille de dragon', "larme d'abysse", 'éclat du néant',
  'cuir tanné', 'charbon ardent', 'étoffe', 'résine', 'gemme brute', 'poudre runique', 'cristal pur', "éclat d'étoile", 'cœur ancien'];
const M = { cuir: 'mat16', charbon: 'mat17', etoffe: 'mat18', resine: 'mat19', gemme: 'mat20', poudre: 'mat21', cristal: 'mat22', etoile: 'mat23', coeur: 'mat24' };
/* Butin en plus du métal et du matériau propres au donjon : chance en % par monstre tué. */
const EXTRAS = [
  { [M.charbon]: 10, [M.cuir]: 6, acier: 0.5, [M.poudre]: 0.2 },
  { [M.cuir]: 15, [M.charbon]: 12, acier: 1, [M.gemme]: 0.5, [M.poudre]: 0.2 },
  { [M.etoffe]: 12, mat1: 5, [M.charbon]: 8, [M.gemme]: 1, [M.poudre]: 0.5 },
  { [M.resine]: 15, [M.charbon]: 10, mat2: 5, [M.gemme]: 1.5, [M.poudre]: 1, mithril: 0.2 },
  { [M.cuir]: 30, [M.resine]: 10, mat3: 5, [M.gemme]: 2, [M.poudre]: 2, mithril: 0.2, [M.cristal]: 0.2 },
  { [M.etoffe]: 25, [M.resine]: 14, mat4: 5, [M.gemme]: 4, [M.poudre]: 3, mithril: 0.5, [M.cristal]: 0.2, [M.etoile]: 0.2 },
  { [M.cuir]: 25, [M.etoffe]: 12, mat5: 5, [M.gemme]: 5, [M.poudre]: 4, mithril: 2, [M.cristal]: 0.5, [M.etoile]: 0.2 },
  { [M.etoffe]: 20, [M.resine]: 10, mat6: 5, [M.gemme]: 6, [M.poudre]: 6, [M.cristal]: 0.8, [M.etoile]: 0.5 },
  { [M.resine]: 25, [M.etoffe]: 14, mat7: 5, [M.gemme]: 7, [M.poudre]: 6, [M.cristal]: 1, [M.etoile]: 0.5, adamant: 0.2 },
  { [M.charbon]: 25, [M.cuir]: 14, mat8: 5, [M.gemme]: 9, [M.poudre]: 8, [M.cristal]: 1.5, adamant: 0.5, [M.etoile]: 0.5 },
  { [M.cuir]: 20, [M.etoffe]: 20, mat9: 5, [M.gemme]: 8, [M.poudre]: 8, [M.cristal]: 2, adamant: 2, [M.etoile]: 0.5 },
  { [M.charbon]: 30, [M.etoffe]: 14, [M.gemme]: 9, [M.poudre]: 9, [M.cristal]: 2.5, [M.etoile]: 0.8, [M.coeur]: 0.2 },
  { [M.etoffe]: 28, mat11: 5, [M.gemme]: 9, [M.poudre]: 9, [M.cristal]: 3, [M.etoile]: 1, orichalque: 0.5, [M.coeur]: 0.2 },
  { [M.cuir]: 22, mat12: 5, [M.gemme]: 9, [M.poudre]: 9, [M.cristal]: 4, orichalque: 2, [M.etoile]: 1.2, [M.coeur]: 0.2 },
  { [M.etoffe]: 22, [M.resine]: 20, [M.gemme]: 9, [M.poudre]: 9, [M.cristal]: 5, [M.etoile]: 1.5, [M.coeur]: 0.5 },
  { [M.etoffe]: 22, [M.cuir]: 22, mat14: 5, [M.gemme]: 9, [M.poudre]: 9, [M.cristal]: 6, [M.etoile]: 2, [M.coeur]: 0.5 },
];
/* Sous ce seuil (en %), un butin est rare : la forge, la guilde et le niveau de l'équipe augmentent sa chance. */
const RARE = 10, RARE_FORGE = 0.03, RARE_GUILDE = 0.02, RARE_NIVEAU = 0.005;
const PART_PETITE = 0.4, EVEIL = 1.2;
const SUBLIME = [1, 1, 2, 4]; /* éclats pour quitter chaque qualité, avant l'effet du rang */

/* tues : monstres tués par victoire, pour le codex. nomBoss (facultatif) : nom propre du boss, montré au codex et dans les récits. */
/* faibleBoss : élément que craint le boss, souvent différent de celui des monstres. */
/* faible / resiste : éléments du monstre. att : son attaque. seuils : statistiques indispensables (moyenne de l'équipe). */
const DONJONS = [
  { n: 'La cave aux rats', mob: 'rat', nom: 'Rat', boss: 'le Roi des rats', dur: 30 * SEC, niv: 1, faible: 'feu', faibleBoss: 'feu', resiste: null, att: 'terre', seuils: {}, xp: 4, or: 5, metal: { fer: 4 }, mat: 3, plan: 0.22, tues: 5 },
  { n: 'Le camp des gobelins', mob: 'gobelin', nom: 'Gobelin', boss: 'le Chef gobelin', dur: MIN, niv: 3, faible: 'terre', faibleBoss: 'terre', resiste: null, att: 'feu', seuils: {}, xp: 9, or: 12, metal: { fer: 6 }, mat: 3, plan: 0.2, tues: 6 },
  { n: 'La crypte oubliée', mob: 'os', nom: 'Squelette', boss: "le Seigneur d'os", dur: 2 * MIN, niv: 5, faible: 'terre', faibleBoss: 'terre', resiste: 'eau', att: 'eau', seuils: { vie: 60 }, xp: 16, or: 24, metal: { fer: 5, acier: 4 }, mat: 3, plan: 0.2, tues: 8 },
  { n: 'Les égouts gluants', mob: 'gelee', nom: 'Gelée', boss: 'la Gelée mère', dur: 4 * MIN, niv: 8, faible: 'feu', faibleBoss: 'agilite', resiste: 'terre', att: 'eau', seuils: { rEau: 28 }, xp: 38, or: 52, metal: { fer: 4, acier: 5 }, mat: 4, plan: 0.2, tues: 10 },
  { n: 'Le bois aux loups', mob: 'loup', nom: 'Loup des brumes', boss: 'la Mère de la meute', dur: 8 * MIN, niv: 11, faible: 'feu', faibleBoss: 'terre', resiste: 'eau', att: 'eau', seuils: { rEau: 33 }, xp: 75, or: 110, metal: { acier: 8 }, mat: 4, plan: 0.22, tues: 12 },
  { n: 'Le nid de soie', mob: 'araignee', nom: 'Araignée', boss: 'la Tisseuse', dur: 18 * MIN, niv: 16, faible: 'eau', faibleBoss: 'feu', resiste: 'terre', att: 'agilite', seuils: { precision: 37, rAgilite: 24 }, xp: 210, or: 300, metal: { acier: 12 }, mat: 6, plan: 0.3, tues: 20 },
  { n: 'La palissade des orcs', mob: 'orc', nom: 'Orc', boss: 'le Seigneur de guerre', dur: 30 * MIN, niv: 20, faible: 'agilite', faibleBoss: 'eau', resiste: 'feu', att: 'terre', seuils: { vie: 319, precision: 65 }, xp: 400, or: 560, metal: { acier: 16 }, mat: 7, plan: 0.35, tues: 26 },
  { n: 'La tour hantée', mob: 'spectre', nom: 'Spectre', boss: 'la Dame blanche', dur: 45 * MIN, niv: 24, faible: 'agilite', faibleBoss: 'eau', resiste: 'terre', att: 'eau', seuils: { precision: 80, rEau: 39 }, xp: 640, or: 870, metal: { acier: 14, mithril: 9 }, mat: 9, plan: 0.4, tues: 35 },
  { n: 'Le temple noyé', mob: 'triton', nom: 'Triton', boss: 'la Reine des marées', dur: 75 * MIN, niv: 28, faible: 'feu', faibleBoss: 'agilite', resiste: 'eau', att: 'terre', seuils: { critique: 42, rTerre: 39 }, xp: 1150, or: 1550, metal: { mithril: 14 }, mat: 11, plan: 0.5, tues: 45 },
  { n: 'La mine aux golems', mob: 'golem', nom: 'Golem', boss: 'le Titan de pierre', dur: 2 * HEURE, niv: 32, faible: 'eau', faibleBoss: 'feu', resiste: 'agilite', att: 'terre', seuils: { critique: 38, rTerre: 56 }, xp: 2000, or: 2700, metal: { mithril: 20 }, mat: 14, plan: 0.6, tues: 60 },
  { n: 'Le manoir du vampire', mob: 'chauvesouris', nom: 'Chauve-souris', boss: 'le Comte écarlate', dur: 3 * HEURE, niv: 37, faible: 'eau', faibleBoss: 'feu', resiste: 'agilite', att: 'feu', seuils: { rFeu: 49, precision: 52 }, xp: 3400, or: 4500, metal: { mithril: 28 }, mat: 17, plan: 0.7, tues: 75 },
  { n: 'La forge du volcan', mob: 'salamandre', nom: 'Salamandre', boss: 'la Reine de braise', dur: 4 * HEURE, niv: 42, faible: 'eau', faibleBoss: 'agilite', resiste: 'feu', att: 'feu', seuils: { rFeu: 49, precision: 63 }, xp: 5200, or: 7000, metal: { mithril: 20, adamant: 16 }, mat: 20, plan: 0.75, tues: 90 },
  { n: 'Le tombeau des sables', mob: 'momie', nom: 'Momie', boss: 'le Pharaon', dur: 6 * HEURE, niv: 47, faible: 'agilite', faibleBoss: 'eau', resiste: 'terre', att: 'feu', seuils: { rFeu: 55, critique: 57 }, xp: 8600, or: 12500, metal: { adamant: 28 }, mat: 25, plan: 0.85, tues: 105 },
  { n: "L'antre de Cendregueule", mob: 'dragon', nom: 'Dragonnet', boss: 'Cendregueule', dur: 8 * HEURE, niv: 53, faible: 'agilite', faibleBoss: 'eau', resiste: 'feu', att: 'feu', seuils: { rFeu: 58, precision: 89, critique: 43 }, xp: 14000, or: 20000, metal: { adamant: 40 }, mat: 30, plan: 0.9, tues: 120 },
  { n: 'Les abysses', mob: 'oeil', nom: 'Œil des abysses', boss: "l'Observateur", dur: 10 * HEURE, niv: 60, faible: 'terre', faibleBoss: 'terre', resiste: 'agilite', att: 'eau', seuils: { rEau: 53, precision: 116, vie: 1359 }, xp: 22000, or: 32000, metal: { adamant: 30, orichalque: 20 }, mat: 34, plan: 0.95, tues: 140 },
  { n: 'La citadelle du néant', mob: 'demon', nom: 'Démon', boss: 'le Seigneur du néant', dur: 12 * HEURE, niv: 68, faible: 'terre', faibleBoss: 'agilite', resiste: 'feu', att: 'agilite', seuils: { rAgilite: 58, precision: 113, critique: 67 }, xp: 34000, or: 50000, metal: { orichalque: 42 }, mat: 40, plan: 1, tues: 160 },
];
/* Histoire de chaque donjon, dans l'ordre de DONJONS : { decouverte, victoire }, 140 caractères au plus. Une entrée absente est ignorée. */
const RECITS = [
  { decouverte: "Des rats grimpent par le nouvel escalier sous la cave. Depuis, ta forge tiédit. Commence par eux.",
    victoire: "Dans le nid de Croûton Ier, une vieille boucle au poinçon du premier forgeron de la guilde. Que fait-elle là ?" },
  { decouverte: "Au camp des gobelins, on vend des pièces au même poinçon. Ils les remontent d'en bas par brouettes.",
    victoire: "Le Chef gobelin avoue : « On ne les vole pas. Quelqu'un les jette, elles ne lui plaisent pas. »" },
  { decouverte: "Plus bas, la crypte. Les anciens de la guilde y reposaient en paix. Le froid les a remis debout.",
    victoire: "Les os se recouchent. Sur une dalle : « Notre premier forgeron est descendu seul chercher un feu plus chaud. »" },
  { decouverte: "Les égouts s'enfoncent sous la crypte. La chaleur de ta forge file vers le bas avec l'eau.",
    victoire: "La Gelée mère fondue, l'eau se calme. La chaleur, elle, coule toujours. En bas, quelque chose l'aspire." },
  { decouverte: "Un bois sous la terre, et des loups qui remontent. Ils ne chassent pas : ils fuient.",
    victoire: "La meute te laisse passer. Elle fuyait un froid qui monte des profondeurs, un peu plus chaque nuit." },
  { decouverte: "Des fils de soie pendent dans le noir. Tous filent vers le bas, tendus comme des cordes à linge.",
    victoire: "La Tisseuse coupe ses fils. Elle livrait de quoi emballer des armures. Des centaines d'armures." },
  { decouverte: "Derrière la palissade, une armée d'orcs. Chaque casque est neuf, chaque lame porte le poinçon.",
    victoire: "Mâchefer lâche son arme : « Le Seigneur du néant nous équipe. Il ne dit jamais pourquoi. »" },
  { decouverte: "Dans la tour hantée, la Dame blanche pleure. Toujours le même nom : celui du premier forgeron.",
    victoire: "Aubeline sèche ses larmes : « Le Seigneur du néant, c'est lui. Mon forgeron. Le froid l'a pris tout entier. »" },
  { decouverte: "Au temple noyé, les tritons montent la garde. Leur Reine a fait une promesse et compte la tenir.",
    victoire: "La Reine des marées cède : « Il m'a demandé de barrer la route, pour que personne ne le voie ainsi. »" },
  { decouverte: "Des golems creusent jour et nuit. Aucun ne se repose, aucun ne garde le métal. Pour qui, tout ça ?",
    victoire: "Moellon s'arrête enfin. Ses chariots de minerai filaient tous au même endroit : la forge du maître." },
  { decouverte: "Un manoir, des chauves-souris, un Comte très poli. Il dit avoir bien connu le premier forgeron.",
    victoire: "Vermeil soupire : « Il voulait un feu qui ne meure jamais. Pour le nourrir, il prend tous les autres. »" },
  { decouverte: "Au cœur du volcan, une forge rallumée. Sur l'enclume encore chaude, le même poinçon.",
    victoire: "La Reine de braise reprend son feu : « Ici, c'était son essai. Sa vraie forge est plus bas, et elle a faim. »" },
  { decouverte: "Sous les sables veille un Pharaon en armure neuve. Il l'a payée fort cher : tout son royaume.",
    victoire: "Le Pharaon te prévient : « Le maître forge bien. Mais il prend toujours plus que le prix convenu. »" },
  { decouverte: "Cendregueule grogne et grelotte. Un dragon qui a froid, ça ne s'était jamais vu.",
    victoire: "Cendregueule ouvre une gueule éteinte : on lui a volé son feu. Tu sais qui, et il reste à descendre." },
  { decouverte: "Les abysses. Noir complet, puis un œil qui s'ouvre. L'Observateur t'attendait.",
    victoire: "L'Observateur cligne : « Le maître sait qu'un forgeron arrive. Il a laissé son enclume chaude. »" },
  { decouverte: "La citadelle du néant. Ferrand, le premier forgeron, martèle sans lever les yeux. À toi de l'arrêter.",
    victoire: "Le marteau de Ferrand se tait. La chaleur remonte, ta forge ronfle. La guilde a retrouvé son feu." },
];
/* Nom propre du boss, montré à côté de son titre. */
{ const noms = ['Croûton Ier', '', '', '', '', '', 'Mâchefer', 'Aubeline', '', 'Moellon', 'Vermeil', '', '', '', '', 'Ferrand']; DONJONS.forEach((d, i) => { if (noms[i]) d.nomBoss = noms[i]; }); }
/* Boss dont la faiblesse a changé à la version 7, avec l'ancienne : on l'annonce une fois à ceux qui la connaissaient. */
const BOSS_AVANT = { 1: 'feu', 3: 'feu', 7: 'feu', 11: 'terre', 12: 'feu', 14: 'feu', 15: 'eau' };

/* ---------- Façons de combattre des boss ---------- */
/* Six familles. reg : réglages lus par combattre(), copiés au départ. dit : cause d'une défaite, {p} est une part en %. */
const FAMILLES = {
  garde: { n: 'Garde', reg: ['force', 'cycle', 'jusqua'], dit: "Sa garde a arrêté {p} % des dégâts de l'équipe." },
  venin: { n: 'Venin', reg: ['force', 'monte', 'sous'], dit: 'Son venin a fait {p} % des dégâts reçus.' },
  renforts: { n: 'Renforts', reg: ['a', 'taille', 'aide'], dit: "Ses renforts ont pris {p} % des coups de l'équipe." },
  rage: { n: 'Rage', reg: ['des', 'pas'], dit: 'Sa rage a fait {p} % des dégâts reçus.' },
  fauche: { n: 'Coup spécial', reg: ['qui', 'tous', 'force'], dit: 'Son coup spécial a fait {p} % des dégâts reçus.' },
  soif: { n: 'Soif', reg: ['force'], dit: "Ses soins ont annulé {p} % des dégâts de l'équipe." },
};
const RAGE_MAX = 2.5, CAUSE_MIN = 0.15; /* plafond de la rage ; part à partir de laquelle une mécanique explique une défaite */
/* Une entrée par donjon : nom, phrase (70 caractères au plus) et mécaniques, un seul exemplaire de chaque famille.
   st et cible : la statistique qui pare la mécanique, et combien il en faut pour la parer toute.
   garde : force, part des dégâts arrêtée ; cycle [a, b], active a tours sur b ; jusqua, dernier tour actif.
   venin : force en coups moyens, partagée par l'équipe ; monte, ajout par tour ; sous, vie du boss sous laquelle il agit.
   renforts : a, vies du boss où ils arrivent ; taille, en part du boss ; aide, ce qu'ils ajoutent aux coups.
   rage : des, premier tour ; pas, ajout par tour. fauche : tous les « tous » tours, force en coups moyens. soif : force, part de vie rendue. */
const MECA = [
  { n: 'Toute la famille', phrase: 'À mi-vie, ses rats font bouclier\u00a0: prévois de quoi les balayer.', l: [{ t: 'renforts', a: [0.5], taille: 0.07, aide: 0 }] },
  { n: 'Colère', phrase: 'Dès le huitième tour, il cogne toujours plus fort. Fais vite.', l: [{ t: 'rage', des: 8, pas: 0.1 }] },
  { n: 'La chasse au chétif', phrase: 'Tous les 4 tours, il vise le plus fragile\u00a0: muscle sa vitalité.', l: [{ t: 'fauche', qui: 'fragile', tous: 4, force: 1.5 }] },
  { n: 'Acide', phrase: "Son acide ronge l'équipe à chaque tour. La résistance eau protège.", l: [{ t: 'venin', st: 'rEau', cible: 45, force: 0.3, dit: "L'acide a fait {p} % des dégâts reçus." }] },
  { n: 'Appel de la meute', phrase: 'Elle appelle sa meute deux fois\u00a0: des boucliers qui mordent.', l: [{ t: 'renforts', a: [0.7, 0.35], taille: 0.15, aide: 0.25 }] },
  { n: 'Venin lent', phrase: 'Son venin monte à chaque tour. Résistance eau, et ne traîne pas.', l: [{ t: 'venin', st: 'rEau', cible: 35, force: 0.13, monte: 0.045 }] },
  { n: 'Armure neuve', phrase: 'Son armure neuve arrête des coups. Le critique passe au travers.', l: [{ t: 'garde', st: 'critique', cible: 30, force: 0.26 }] },
  { n: 'Voile', phrase: 'Deux tours sur quatre, son voile égare les coups. Vise juste.', l: [{ t: 'garde', st: 'precision', cible: 170, force: 0.42, cycle: [2, 4] }] },
  { n: 'Raz-de-marée', phrase: 'Tous les 4 tours, sa vague frappe tout le monde\u00a0: vitalité pour tous.', l: [{ t: 'fauche', qui: 'tous', tous: 4, force: 2 }] },
  { n: 'Bloc de pierre', phrase: 'Sa roche tient 6 tours, sauf au critique. Il écrase le plus fragile.', l: [{ t: 'garde', st: 'critique', cible: 75, force: 0.48, jusqua: 6 }, { t: 'fauche', qui: 'fragile', tous: 5, force: 1.5 }] },
  { n: 'Soif de sang', phrase: 'Ses coups le soignent. Plus la cible a de vie, moins il en reprend.', l: [{ t: 'soif', force: 0.15 }] },
  { n: 'Tout brûle', phrase: 'Sous la moitié de sa vie, elle embrase la salle. Résistance feu\u00a0!', l: [{ t: 'venin', st: 'rFeu', cible: 70, force: 0.42, sous: 0.5, dit: 'Le feu a fait {p} % des dégâts reçus.' }] },
  { n: 'Gardes du tombeau', phrase: 'Ses gardes accourent, et tous les 4 tours il vise le plus fragile.', l: [{ t: 'renforts', a: [0.6], taille: 0.2, aide: 0.2 }, { t: 'fauche', qui: 'fragile', tous: 4, force: 1.3 }] },
  { n: 'Souffle et fureur', phrase: "Tous les 5 tours, son souffle balaie l'équipe. Au 10e, il enrage.", l: [{ t: 'fauche', qui: 'tous', tous: 5, force: 2 }, { t: 'rage', des: 10, pas: 0.08 }] },
  { n: 'Il voit tout', phrase: "Il esquive l'imprécis et, tous les 3 tours, vise le plus fragile.", l: [{ t: 'garde', st: 'precision', cible: 240, force: 0.22 }, { t: 'fauche', qui: 'fragile', tous: 3, force: 1.4 }] },
  { n: 'Forge affamée', phrase: 'Armure fermée 3 tours sur 5, sauf au critique. Ses coups le soignent.', l: [{ t: 'garde', st: 'critique', cible: 90, force: 0.24, cycle: [3, 5] }, { t: 'soif', force: 0.12 }] },
];
/* Ce qui compense la mécanique de chaque boss, calculé par "node test/calibrer.js" : l'équipe frappe plus fort face à lui, et il frappe moins fort. */
const COMPENSE = [1.07, 1.05, 1.1, 1.05, 1.2, 1.13, 1.12, 1.04, 1.11, 1.11, 1.1, 1.01, 1.19, 1.11, 1.17, 1.09];
const GRAINES = 400; /* combats joués pour la réussite affichée */

/* ---------- Compétences ---------- */
/* Un choix à chacun de ces niveaux. rang : lequel. classe : absente si l'option est commune.
   fx(t, el) : sur les statistiques, après la classe ; el, élément favori. mob, boss : dégâts multipliés. selon(t) : pareil, d'après les statistiques.
   pare : parade en plus, par famille. equipe : { vie, degats, res, pare } pour toute l'équipe. combat : effets joués par combattre().
   fidele, maitre : bonus d'une grande panoplie complète, et lignes de l'arme. */
const COMP_NIVEAUX = [10, 30, 45];
const COMPETENCES = {
  rempart: { n: 'Rempart', classe: 'guerrier', rang: 0, t: '+7\u00a0% de vitalité, et attire les coups', fx: (t) => { t.vie *= 1.07; }, combat: { attire: 2 } },
  epaule: { n: "Coup d'épaule", classe: 'guerrier', rang: 0, t: '+12\u00a0% de dégâts contre les monstres', mob: 1.12 },
  debout: { n: 'Dernier debout', classe: 'guerrier', rang: 1, t: 'Une fois par combat, se relève avec 5\u00a0% de sa vie', combat: { tient: 0.05 } },
  poids: { n: 'Poids du marteau', classe: 'guerrier', rang: 1, t: "3\u00a0% de sa vitalité s'ajoutent à ses éléments", fx: (t) => { Object.keys(ELEMENTS).forEach((e) => { t[e] += 0.03 * t.vie; }); } },
  tir: { n: 'Tir préparé', classe: 'archer', rang: 0, t: '+18\u00a0% de dégâts aux 2 premiers tours de chaque salle', combat: { debut: 1.18 } },
  percante: { n: 'Flèche perçante', classe: 'archer', rang: 0, t: '+7\u00a0% de critique, et perce mieux les gardes', fx: (t) => { t.critique += 7; }, pare: { garde: 0.2 } },
  faucon: { n: 'Œil du faucon', classe: 'archer', rang: 1, t: '+1\u00a0% de dégâts par 12 de précision, 12\u00a0% au plus', selon: (t) => 1 + Math.min(12, Math.floor(t.precision / 12)) / 100 },
  derniere: { n: 'Dernière flèche', classe: 'archer', rang: 1, t: '+40\u00a0% de dégâts sur un ennemi sous 30\u00a0% de vie', combat: { acheve: 1.4 } },
  allonge: { n: 'Allonge', classe: 'lancier', rang: 0, t: '+12\u00a0% de dégâts contre le boss', boss: 1.12 },
  haute: { n: 'Garde haute', classe: 'lancier', rang: 0, t: "+1\u00a0% à toutes les résistances de l'équipe", equipe: { res: 1 } },
  muraille: { n: 'Muraille', classe: 'lancier', rang: 1, t: "+4\u00a0% de vitalité. L'équipe pare mieux les coups spéciaux", fx: (t) => { t.vie *= 1.04; }, equipe: { pare: { fauche: 0.2 } } },
  contre: { n: 'Contre', classe: 'lancier', rang: 1, t: 'Riposte aux coups directs, avec 22\u00a0% de ses dégâts', combat: { contre: 0.22 } },
  duel: { n: 'Duel', classe: 'duelliste', rang: 0, t: '+14\u00a0% de dégâts contre le boss', boss: 1.14 },
  entree: { n: 'Entrée fracassante', classe: 'duelliste', rang: 0, t: '+20\u00a0% de dégâts aux 2 premiers tours de chaque salle', combat: { debut: 1.2 } },
  lame: { n: 'Lame parfaite', classe: 'duelliste', rang: 1, t: 'Son critique au-dessus de 20\u00a0% compte pour 1,4', fx: (t) => { t.critique += 0.4 * Math.max(0, t.critique - 20); } },
  grace: { n: 'Coup de grâce', classe: 'duelliste', rang: 1, t: '+30\u00a0% de dégâts sur un ennemi sous 30\u00a0% de vie', combat: { acheve: 1.3 } },
  embrasement: { n: 'Embrasement', classe: 'mage', rang: 0, t: '+12\u00a0% de dégâts contre les monstres', mob: 1.12 },
  concentration: { n: 'Concentration', classe: 'mage', rang: 0, t: '+7\u00a0% à son meilleur élément, -10\u00a0% aux autres', fx: (t, el) => { const max = Math.max(...Object.keys(ELEMENTS).map((e) => t[e])), k = t[el] === max ? el : Object.keys(ELEMENTS).find((e) => t[e] === max); Object.keys(ELEMENTS).forEach((e) => { t[e] *= e === k ? 1.07 : 0.9; }); } },
  barriere: { n: 'Barrière', classe: 'mage', rang: 1, t: 'Équipe\u00a0: +2\u00a0% de vitalité, pare mieux venin, acide et feu', equipe: { vie: 0.02, pare: { venin: 0.2 } } },
  surcharge: { n: 'Surcharge', classe: 'mage', rang: 1, t: '+16\u00a0% de dégâts aux 2 premiers tours de chaque salle', combat: { debut: 1.16 } },
  poches: { n: 'Poches pleines', classe: 'voleur', rang: 0, t: '+20\u00a0% de butin', fx: (t) => { t.butin += 20; } },
  vicieuse: { n: 'Lame vicieuse', classe: 'voleur', rang: 0, t: '+14\u00a0% de dégâts contre le boss', boss: 1.14 },
  ombre: { n: 'Ombre', classe: 'voleur', rang: 1, t: '+6\u00a0% de vitalité. Moins visé, jamais comme le plus fragile', fx: (t) => { t.vie *= 1.06; }, combat: { attire: 0.7, ombre: 1 } },
  bas: { n: 'Coup bas', classe: 'voleur', rang: 1, t: '+28\u00a0% de dégâts sur un ennemi sous 30\u00a0% de vie', combat: { acheve: 1.28 } },
  soin: { n: 'Soin', classe: 'pretre', rang: 0, t: "Entre deux salles, l'équipe regagne 0,5\u00a0% de sa vie", combat: { soin: 0.005 } },
  benediction: { n: 'Bénédiction', classe: 'pretre', rang: 0, t: "+2\u00a0% de dégâts pour toute l'équipe", equipe: { degats: 0.02 } },
  purification: { n: 'Purification', classe: 'pretre', rang: 1, t: 'Équipe\u00a0: +4\u00a0% de vitalité, pare mieux venin, acide et feu', equipe: { vie: 0.04, pare: { venin: 0.2 } } },
  releve: { n: 'Relève', classe: 'pretre', rang: 1, t: 'Une fois par combat, relève un allié avec 3\u00a0% de vie', combat: { releve: 0.03 } },
  bouillant: { n: 'Sang bouillant', classe: 'berserker', rang: 0, t: '+11\u00a0% de dégâts sous la moitié de sa vie', combat: { sang: 1.11 } },
  peau: { n: 'Peau dure', classe: 'berserker', rang: 0, t: '+6\u00a0% de vitalité', fx: (t) => { t.vie *= 1.06; } },
  fracas: { n: 'Fracas', classe: 'berserker', rang: 1, t: '+6\u00a0% de critique, et perce mieux les gardes', fx: (t) => { t.critique += 6; }, pare: { garde: 0.25 } },
  carnage: { n: 'Carnage', classe: 'berserker', rang: 1, t: '+30\u00a0% de dégâts sur un ennemi sous 30\u00a0% de vie', combat: { acheve: 1.3 } },
  fidele: { n: 'Fidèle', rang: 2, t: 'Bonus des grandes panoplies complètes\u00a0: +13\u00a0%', fidele: 1.13 },
  depareille: { n: 'Dépareillé', rang: 2, t: '+1,5\u00a0% éléments et vitalité par bonus de panoplie, 3 au plus', paires: 0.015 },
  maitre: { n: 'Arme de maître', rang: 2, t: "Les lignes de son arme comptent 14\u00a0% de plus", maitre: 1.14 },
};

/* Avant la version 4 il n'y avait que 8 donjons : place de chacun dans la liste actuelle. */
const ANCIENS_DONJONS = [0, 2, 4, 5, 7, 9, 11, 13];
/* Points de vie et attaque des donjons, calculés par "node test/calibrer.js". */
const FORCE = [{ pv: 29, att: 72 }, { pv: 180, att: 340 }, { pv: 374, att: 662 }, { pv: 433, att: 1181 }, { pv: 678, att: 1785 }, { pv: 564, att: 1758 }, { pv: 726, att: 1450 }, { pv: 1176, att: 3621 }, { pv: 1692, att: 4668 }, { pv: 2082, att: 10200 }, { pv: 2040, att: 8559 }, { pv: 2164, att: 11191 }, { pv: 4010, att: 16455 }, { pv: 4159, att: 19018 }, { pv: 6783, att: 20673 }, { pv: 8358, att: 24714 }];

const MENACE_MAX = 4, MENACE_DUR = [1, 1.7, 2.4, 3.1, 3.8]; /* difficulté multipliée à chaque menace */
const EQUIPE_MAX = 3, ENCHAINE_MAX = 2 * HEURE;
const FILE_BASE = 6, FILE_ETABLI = 3, LENT_DUREE = 8, LENT_MAITRISE = 40; /* file de forge, et forge lente */
const POINCON_MAITRISE = 2, POINCON_LIGNES = 0.01; /* bonus permanents de chaque poinçon */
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

/* Apparence de chaque classe quand l'aventurier ne porte pas d'armure. */
const HABITS = {
  guerrier: ['#8d8f9c', '#5b5d6b'], archer: ['#4f9e5c', '#2f6b45'], lancier: ['#4d7fc4', '#30528c'], duelliste: ['#b83a4b', '#7c2338'],
  mage: ['#5a4fc4', '#3b3290'], voleur: ['#4a5560', '#2f3740'], pretre: ['#e9dfc4', '#b8a77e'], berserker: ['#7a5038', '#543524'],
};
/* Aventuriers présents dès le départ, puis ceux que l'ancien dortoir faisait venir (utile aux anciennes parties). */
const HEROS = [
  { n: 'Brune', f: 1, classe: 'guerrier', el: 'terre', cheveux: '#8a2f1c', habit: ['#d8842c', '#a35a1c'], longs: 1 },
  { n: 'Éloi', classe: 'archer', el: 'feu', cheveux: '#e8c55a' },
  { n: 'Odile', f: 1, classe: 'lancier', el: 'eau', cheveux: '#dfe6ee', longs: 1 },
  { n: 'Sacha', classe: 'duelliste', el: 'agilite', cheveux: '#2c2238' },
  { n: 'Tancrède', classe: 'guerrier', el: 'feu', cheveux: '#5a3a22', barbe: 1 },
  { n: 'Maëlle', f: 1, classe: 'duelliste', el: 'agilite', cheveux: '#c2527e', habit: ['#7a5bb0', '#4c3780'], longs: 1 },
];
const PRENOMS = {
  f: ['Aliénor', 'Mahaut', 'Isaure', 'Ysolde', 'Berthe', 'Clotilde', 'Hermine', 'Gersende', 'Sibylle', 'Perrine', 'Oriane', 'Flore', 'Blanche', 'Jehanne', 'Mélisande', 'Rosemonde'],
  m: ['Gauvain', 'Thibaut', 'Enguerrand', 'Baudouin', 'Renaud', 'Aubin', 'Florimond', 'Perceval', 'Guillaume', 'Lancelin', 'Gontran', 'Anselme', 'Bertrand', 'Yvain', 'Foulques', 'Tristan'],
};
const CHEVEUX = ['#8a2f1c', '#e8c55a', '#dfe6ee', '#2c2238', '#5a3a22', '#c2527e', '#d96a2b', '#6b8f4a'];
/* Recrutement : par niveau du bureau, nombre de candidats et chances de talent [aucun, courant, rare, héroïque]. */
const BUREAU = [null, { nb: 3, talents: [70, 28, 2, 0] }, { nb: 4, talents: [45, 43, 11, 1] }, { nb: 5, talents: [20, 50, 24, 6] }];
const CANDIDATS_DUREE = 4 * HEURE, HEROS_MIN = 2;
const prixRecrue = (niv, rang) => Math.round(50 * niv ** 1.7 * [1, 1.6, 3, 6][rang]);

const AFFINITE = 1.25, PART_BOSS = 0.4; /* part du combat passée contre le boss */
/* Combat : quatre salles puis le boss. tours : durée d'une salle pour une équipe de force 1 ; degats : ce que les monstres infligent à cette équipe
   dans tout le donjon, en part de sa vie ; ecart : variation d'un coup ; critique et violent : [chance, multiplicateur], sans changer la moyenne. */
const SALLES = 5, COMBAT = { tours: 4, degats: 0.76, ecart: [0.2, 0.3], critique: [0.1, 2], violent: [0.12, 3] };
/* Réussite selon la force, tous les 0,05 à partir de 0,7 : mesurée sur de vrais combats par test/calibrer.js. */
const COURBE = [0, 0.02, 0.14, 0.41, 0.7, 0.89, 0.97, 0.99, 1];

/* ---------- Boutique ---------- */
/* Prix d'achat à l'unité : volontairement bien plus cher que d'aller chercher le butin. */
const PRIX = { fer: 6, acier: 35, mithril: 400, adamant: 1500, orichalque: 5000 };
[8, 15, 30, 55, 90, 200, 290, 400, 580, 800, 1100, 1500, 2200, 3000, 4500, 7000,
  10, 6, 12, 14, 120, 300, 3000, 30000, 100000].forEach((p, i) => { PRIX['mat' + i] = p; });
const REVENTE = 0.1, JAMAIS_VENDUS = ['mat23', 'mat24'];
/* Prix d'une arme de la boutique (arc, bâton) par panoplie, et base de la revente des équipements. */
const PRIX_ARME = [25, 60, 120, 500, 800, 1300, 4000, 6000, 10000, 17000, 28000, 45000, 50000, 55000, 65000, 90000, 120000];
const VALEUR_ARME = [25, 60, 120, 500, 800, 1300, 4000, 6000, 10000, 17000, 28000, 45000, 70000, 95000, 120000, 220000, 350000];
const REVENTE_OBJET = 0.07, ARRIVAGE = 4 * HEURE;
/* Commandes de la guilde. chance : part des forges qui doit atteindre la qualité demandée. ecart : rangs sous la meilleure pièce. */
const COMMANDES = { des: 4, nb: 3, duree: 4 * HEURE, forgeMax: HEURE, ecart: 3, chance: 0.35, plus: 3, partPrix: 0.8, tempsOr: 20 * MIN, essence: 3, metal: 1.5 };

const geo = (a, r) => (l) => ({ or: Math.round(a * r ** l) });
/* zero : le niveau 0 s'affiche tel quel. sansRare : ne compte pas dans la chance des butins rares. icone : nom de l'icône s'il diffère. */
const AMELIOS = {
  foyer: { g: 'forge', n: 'Foyer', max: 4, fx: (l) => `Meilleur métal : ${MK[l]}. Maîtrise +${MAITRISE.foyer} par niveau au-dessus du métal forgé`, cout: (l) => [{ or: 200, fer: 60 }, { or: 5000, acier: 180 }, { or: 45000, mithril: 160 }, { or: 250000, adamant: 120 }][l] },
  enclume: { g: 'forge', n: 'Enclume', max: 10, fx: (l) => `Temps de forge : ${Math.round(100 * 0.88 ** l)} %. Maîtrise +${MAITRISE.enclume * l}`, cout: geo(40, 2.1) },
  outils: { g: 'forge', n: 'Outils', max: 8, fx: (l) => `Maîtrise +${MAITRISE.outils * l}`, cout: geo(80, 2.3) },
  etabli: { g: 'forge', n: 'Établi', max: 4, zero: 1, sansRare: 1, icone: 'etagere', fx: (l) => `File de ${FILE_BASE + FILE_ETABLI * l} pièces${l ? `. Forge lente : ${lentDuree()} fois plus long, maîtrise +${LENT_MAITRISE}` : ''}`, cout: (l) => [{ or: 3000, acier: 60 }, { or: 20000, mithril: 60 }, { or: 90000, mithril: 250 }, { or: 250000, adamant: 120 }][l] },
  bureau: { g: 'guilde', n: 'Bureau de recrutement', max: 3, zero: 1, fx: (l) => (l ? `${BUREAU[l].nb} candidats, ${100 - BUREAU[l].talents[0]} % de chance d'avoir un talent` : 'Fermé'), cout: (l) => [{ or: 60 }, { or: 12000, mithril: 40 }, { or: 150000, adamant: 80 }][l] },
  dortoir: { g: 'guilde', n: 'Dortoir', max: 7, fx: (l) => `${3 + l} lits`, cout: (l) => [{ or: 400 }, { or: 2500 }, { or: 9000 }, { or: 25000 }, { or: 60000 }, { or: 140000 }, { or: 300000 }][l] },
  cartes: { g: 'guilde', n: 'Salle des cartes', max: 2, fx: (l) => `Expéditions en même temps : ${1 + l}`, cout: (l) => [{ or: 1500, fer: 150 }, { or: 60000, mithril: 200 }][l] },
  terrain: { g: 'guilde', n: "Terrain d'entraînement", max: 10, fx: (l) => `Expérience : +${10 * l} %`, cout: geo(60, 2.1) },
  comptoir: { g: 'guilde', n: 'Comptoir', max: 10, fx: (l) => `Or des donjons : +${10 * l} %`, cout: geo(70, 2.1) },
  biblio: { g: 'guilde', n: 'Bibliothèque', max: 8, fx: (l) => `Chance de trouver un plan : +${10 * l} %`, cout: geo(120, 2.3) },
};

/* ---------- Voies ---------- */
/* Choix exclusifs, deux pour la forge et deux pour la guilde. ouvre : [amélioration, valeur de am(), son nom dans une phrase]. des : donjons ouverts qu'il faut aussi. */
const VOIES = {
  atelier: { g: 'forge', n: "Rythme de l'atelier", ouvre: ['etabli', 2, "l'établi"], o: {
    fournee: { n: 'Fournée', t: 'Une pièce rapide identique à la précédente dans la file prend 2 fois moins de temps.' },
    couvert: { n: 'Feu couvert', t: 'La forge lente prend 5 fois plus de temps, au lieu de 8.' } } },
  reprise: { g: 'forge', n: 'Pièces ratées', ouvre: ['foyer', 3, 'le foyer'], o: {
    refonte: { n: 'Refonte', t: 'Fondre rend aussi la moitié des matériaux autres que le métal.' },
    trempe: { n: 'Trempe sûre', t: "Retremper ne baisse jamais la ligne, mais coûte 2 fois plus d'essence." } } },
  equipes: { g: 'guilde', n: 'Qui part', ouvre: ['cartes', 1, 'la salle des cartes'], o: {
    eclaireurs: { n: 'Éclaireurs', t: "+15\u00a0% de butin par place vide dans l'équipe." },
    compagnons: { n: 'Compagnons', t: "Dans une équipe, 5 niveaux ou plus sous le meilleur\u00a0: +60\u00a0% d'expérience." } } },
  carnet: { g: 'guilde', n: 'Carnet de commandes', ouvre: ['comptoir', 5, 'le comptoir'], des: COMMANDES.des, o: {
    fideles: { n: 'Clients fidèles', t: '5 commandes toutes les 12 h, au lieu de 3 toutes les 4 h.' },
    exigeants: { n: 'Clients exigeants', t: '3 commandes toutes les 4 h\u00a0: une qualité un cran plus haut, payée au moins double.' } } },
};
const VOIE_PRIX = 2; /* prix d'un changement, en or du donjon le plus haut */
const FOURNEE = 0.5, LENT_COUVERT = 5, REFONTE = 0.5, TREMPE_PRIX = 2, ECLAIREURS = 15, COMPAGNONS = { ecart: 5, xp: 1.6 };
const FIDELES = { nb: 5, duree: 12 * HEURE }, EXIGEANTS = { gain: 2, chef: 4 };

/* ---------- Aides d'enclume ---------- */
/* Une par pièce au plus. Elles viennent des échos et des visiteurs. */
const AIDES = {
  soufflet: { n: 'Coup de soufflet', t: 'Pour une pièce\u00a0: 2 fois moins de temps de forge.' },
  main: { n: 'Main sûre', t: 'Pour une pièce\u00a0: maîtrise +40, donc de plus belles chances.' },
  braise: { n: 'Braise claire', t: "Pour une pièce\u00a0: qualité un cran plus haut. Rendue si elle sortait déjà chef-d'œuvre." },
};
const SOUFFLET = 0.5, MAIN_SURE = 40;

/* ---------- Écho de la semaine ---------- */
/* Une règle de combat par semaine, dans la forme de MECA. st : « res » est la résistance à l'attaque du donjon évoqué. La cible vient d'ECHO_CIBLES. */
const ECHOS = [
  { n: 'Écorce et colère', phrase: 'Sa peau arrête les coups, sauf au critique. Au 10e tour, il enrage.', l: [{ t: 'garde', st: 'critique', force: 0.24 }, { t: 'rage', des: 10, pas: 0.08 }] },
  { n: 'Brume et chasse', phrase: 'Brume 2 tours sur 4. Tous les 5 tours, il vise le plus fragile.', l: [{ t: 'garde', st: 'precision', force: 0.3, cycle: [2, 4] }, { t: 'fauche', qui: 'fragile', tous: 5, force: 1.4 }] },
  { n: 'Miasmes', phrase: "Son souffle ronge l'équipe, un peu plus à chaque tour.", l: [{ t: 'venin', st: 'res', force: 0.2, monte: 0.03 }] },
  { n: 'Ruée', phrase: 'Il appelle les siens deux fois. Prévois de quoi les balayer.', l: [{ t: 'renforts', a: [0.7, 0.35], taille: 0.15, aide: 0.25 }] },
  { n: 'Traque', phrase: 'Tous les 3 tours, il vise le plus fragile.', l: [{ t: 'fauche', qui: 'fragile', tous: 3, force: 1.4 }] },
  { n: 'Grande vague', phrase: "Tous les 4 tours, il frappe toute l'équipe.", l: [{ t: 'fauche', qui: 'tous', tous: 4, force: 2 }] },
  { n: 'Faim de meute', phrase: 'Ses coups le soignent, et à mi-vie sa bande accourt.', l: [{ t: 'soif', force: 0.12 }, { t: 'renforts', a: [0.5], taille: 0.12, aide: 0.2 }] },
  { n: 'Fureur', phrase: 'Dès le 6e tour, il cogne toujours plus fort. Fais vite.', l: [{ t: 'rage', des: 6, pas: 0.1 }] },
];
/* Pour parer toute la mécanique au rang P : base + pas × P. */
const ECHO_CIBLES = { critique: [25, 4], precision: [60, 12], res: [35, 2] };
/* Comme COMPENSE, un nombre par règle, calculé par "node test/calibrer.js". */
const COMPENSE_ECHO = [1.2, 1.12, 1, 1.2, 1.13, 1.1, 1.16, 1.13];
/* Donjons ouverts qu'il faut ; durée la plus longue ; difficulté des trois degrés, avant et après la citadelle. */
const ECHO_DES = 7, ECHO_DUREE = 4 * HEURE, ECHO_DEGRES = { avant: [0.6, 1, 1.6], apres: [1.7, 2.6, 3.8] };

/* ---------- Visiteurs ---------- */
const VISITEURS = {
  colporteur: { n: 'Le colporteur', t: '«\u00a0Mon sac est trop lourd. Allège-moi.\u00a0»' },
  apprentie: { n: "L'apprentie", t: '«\u00a0Je peux aider\u00a0? Je fais vite, ou je fais bien.\u00a0»' },
  collectionneur: { n: 'La collectionneuse', t: "«\u00a0Il me faut cette pièce. J'ai tout mon temps.\u00a0»" },
  filon: { n: 'Le mineur', t: "«\u00a0Un filon\u00a0! Je ne peux porter qu'un sac.\u00a0»" },
  maitre: { n: 'Le vieux maître', t: '«\u00a0Je te laisse mes restes, ou mon geste\u00a0?\u00a0»' },
  rouille: { n: 'La pièce rouillée', t: '«\u00a0Trouvée en bas. Tu la sauves ou tu la fonds\u00a0?\u00a0»' },
};
/* repos : entre une réponse et l'arrivée suivante, plus un écart tiré au sort. lot : matériaux ou métal d'un sac. prix : part du prix de la boutique. collection : sur la récompense d'une commande. */
const VISITES = { des: 5, repos: 18 * HEURE, ecart: 4 * HEURE, lot: 8, prix: 0.5, collection: 1.2, essence: 8, fonte: 3, sauver: 0.5 };
