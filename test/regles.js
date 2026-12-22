/* Vérifications rapides des règles : node test/regles.js */
global.verifier = (nom, ok) => { console.log((ok ? 'ok   ' : 'ÉCHEC ') + nom); if (!ok) process.exitCode = 1; };
require('./charger')(`
(() => {
  S = nouvellePartie(0); hasard = () => 0.5;
  verifier('une forge paye puis équipe la pièce', lancerForge(0, 'arme', 'marteau') && S.metal.fer === 20 && (avancer(MIN), S.heros[0].gear.arme === 1));
  verifier('un plan inconnu ne se forge pas', !lancerForge(1, 'arme', 'marteau'));
  verifier("un arc ne se forge pas, il s'achète", !lancerForge(0, 'arme', 'arc') && !!acheterArme('arc', 0) && S.heros[1].gear.arme === 2 && S.or === 60 - PRIX_ARME[0]);
  verifier('un héros ne porte que l\\'arme de sa classe', peutPorter(1, S.objets[2]) && !peutPorter(0, S.objets[2]) && !peutPorter(1, S.objets[1]));
  verifier('acheter puis revendre fait perdre de l\\'or', Object.keys(PRIX).every((k) => prixVente(k) < PRIX[k]));
  verifier('acheter les matériaux pour forger et revendre fait perdre de l\\'or', SETS.every((s, set) => s.slots.every((slot) => prixObjet({ set, slot, plus: 0, jets: { a: 1 } }) < Object.entries(coutForge(set, slot)).reduce((a, [k, v]) => a + PRIX[k] * v, 0))));
  verifier('une vente peut être annulée', (() => { ranger({ set: 0, slot: 'arme', type: 'lance', plus: 0, jets: { feu: .5 } }); const or = S.or; return vendreObjet(3) && S.or > or && !S.objets[3] && racheter() && S.or === or && !!S.objets[3]; })());
  verifier('une pièce portée ne se vend pas', !vendreObjet(1));
  { const v = { v: 2, t: 0, ouvert: 4, sel: 3, or: 0, am: {}, metal: {}, mats: [1, 2, 3, 4, 5, 6, 7, 8], plans: { '0-arme': 1, '3-heaume': 1 }, plansPlus: { 2: 1 }, victoires: { 0: 9, 1: 4, 2: 1 }, menace: [2, 1, 1, 0, 0, 0, 0, 0], exp: [], objets: { 1: { id: 1, slot: 'arme', jets: { foudre: 0.7, rGivre: 0.2 } }, 2: { id: 2, slot: 'arme' }, 3: { id: 3, slot: 'heaume' } }, heros: [{ gear: {}, alloc: { givre: 3 } }, { gear: { arme: 1 } }], file: [{ slot: 'arme' }] }; migrer(v);
    verifier('une ancienne partie est convertie', v.v === 4 && v.objets[1].type === 'arc' && v.objets[2].type === 'epee' && !v.objets[3].type && v.file[0].type === 'epee' && !!v.boutique && v.objets[1].jets.agilite === 0.7 && v.objets[1].jets.rEau === 0.2 && v.heros[0].alloc.eau === 3);
    verifier('les anciens donjons, plans et matériaux suivent leur nouveau numéro', v.ouvert === 6 && v.sel === 5 && v.mats[5] === 4 && v.mats[13] === 8 && v.mats[1] === 0 && v.mats.length === MATS.length && v.plans['5-heaume'] === 1 && v.plansPlus[4] === 1 && v.victoires[2] === 4 && v.menace[4] === 1 && v.codex[4] === 12); }
  verifier('les jets restent entre 60 et 100 % du budget', valeurLigne(S.objets[1], 'feu', 0) === 5 && valeurLigne(S.objets[1], 'feu', 1) === 8);
  const nue = force([0, 1], 4), jauge = statsHeros(0); jauge.rEau = 60;
  verifier('un seuil manqué écrase la force', nue.r === 0 && nue.brute > 0 && force([0], 4, 0, { 0: jauge }).r === force([0], 4, 0, { 0: jauge }).brute);
  verifier('le codex cache la faiblesse avant 100 monstres', !palier(2, 'faible') && (tuer(2, 99), !palier(2, 'faible')) && (tuer(2, 1), palier(2, 'faible')) && !palier(2, 'boss'));
  { const a = degats(0, statsHeros(0), 2).v; tuer(2, 400); verifier('500 monstres tués donnent +10 % de dégâts', Math.abs(degats(0, statsHeros(0), 2).v / a - 1.1) < 1e-9); }
  const c0 = chancesQualite(0), c9 = chancesQualite(140);
  verifier('la maîtrise augmente les chances de belle qualité', Math.abs(c9.reduce((a, b) => a + b, 0) - 1) < 1e-9 && c9[4] > 5 * c0[4] && c9[0] < c0[0]);
  verifier('les améliorations de la forge augmentent la maîtrise', (() => { const a = maitrise(0); S.am = { outils: 1, enclume: 1, foyer: 1 }; const b = maitrise(0); S.am = {}; return a === 0 && b === 27; })());
  { const o = S.objets[1]; S.essence = 1e6; hasard = Math.random; const [a, b] = QUALITES[o.q].jets; let ok = true; for (let i = 0; i < 20; i++) { S.essence = 1e9; retremper(o, 'feu'); ok = ok && o.jets.feu >= a && o.jets.feu <= b; } verifier('retremper reste dans la fourchette de la qualité', ok); }
  hasard = () => 0; partir(0, 0, [0, 1], true, S.t); const t0 = S.t; avancer(t0 + 48 * HEURE);
  verifier("l'enchaînement s'arrête après la limite d'absence", S.exp.length === 0 && S.victoires[0] * 18 * SEC < 13 * HEURE && S.victoires[0] > 100);
  verifier('la victoire ouvre le donjon suivant et donne des plans', S.ouvert === 2 && plansManquants(0).length === 0 && plusMax() === 3);
  S.heros[0].niv = 60; verifier("un héros trop fort n'apprend presque plus rien", freinXp(0, 0, 0) === 0.05);

  /* Version 4 */
  verifier('chaque donjon laisse 5 à 10 matériaux, dont un à 0,5 % ou moins', DONJONS.every((_, d) => { const l = tableButin(d); return l.length >= 5 && l.length <= 10 && Math.min(...l.map((x) => x.base)) <= 0.5; }));
  { const p = (niv) => tableButin(5, 0, 0, niv).find((x) => x.k === M.etoile).p; S.am = {}; const a = p(1); S.am = { foyer: 2 }; const b = p(1); S.am = { foyer: 2, terrain: 2 }; const c = p(1), e = p(50); S.am = {};
    verifier('la forge, la guilde et le niveau augmentent les butins rares', a > 0.2 && b > a && c > b && e > c); }
  S = nouvellePartie(0); hasard = Math.random; S.or = 1e6;
  verifier('sans bureau, personne à recruter', !garnirBureau(1) && !recruter(0) && S.heros.length === 2);
  S.am.bureau = 1; garnirBureau(1); { const or = S.or, c = S.recrues.liste[0], q = prixCandidat(c);
    verifier('le bureau ouvert permet de recruter contre de l\\'or', S.recrues.liste.length === 3 && recruter(0) && S.heros.length === 3 && S.or === or - q && def(2).n === c.def.n); }
  verifier('sans lit libre, pas de recrue', !recruter(0) && (S.am.dortoir = 1, recruter(0)) && S.heros.length === 4);
  verifier('on renvoie un aventurier, sauf pendant une expédition', (() => { partir(0, 0, [0], false, 1); const a = renvoyer(2); S.exp = []; return !a && renvoyer(2) && S.heros.length === 3; })());
  verifier('toutes les classes se calculent', Object.keys(CLASSES).every((c) => { S.heros[2].def = { n: 'X', classe: c, el: 'feu' }; return statsHeros(2).vie > 0 && force([0, 1, 2], 3).detail.every((x) => x.v > 0 && x.pv > 0); }));
  { S = nouvellePartie(0); const tr = []; for (const set of [2, 3, GRANDES + 1, GRANDES + 2]) for (const slot of SETS[set].slots) for (let i = 0; i < 2; i++) { const q = tirerQualite(60); S.objets[S.idn = (S.idn || 100) + 1] = { id: S.idn, set, slot, ...(slot === 'arme' ? { type: 'marteau' } : {}), plus: 0, q, jets: tirerJets(set, slot, q) }; }
    const n0 = force([0], 3).brute; S.equipe = [0]; const change = equiperVite(0, 3), f = force([0], 3), sets = new Set(Object.values(S.heros[0].gear).map((id) => S.objets[id].set)), encore = equiperVite(0, 3);
    verifier("l'équipement rapide améliore et remplit les sept emplacements", change && f.brute > n0 && Object.keys(S.heros[0].gear).length === 7);
    verifier("l'équipement rapide mélange les panoplies et se stabilise", sets.size > 1 && !encore);
    const simple = Object.keys(SLOTS).every((s) => libres(s).filter((o) => peutPorter(0, o)).every((o) => noteTenue([0], 3, 0, 0, { ...Object.fromEntries(Object.entries(S.heros[0].gear).map(([k, id]) => [k, S.objets[id]])), [s]: o }) <= noteTenue([0], 3, 0, 0, Object.fromEntries(Object.entries(S.heros[0].gear).map(([k, id]) => [k, S.objets[id]]))) * 1.00001));
    verifier("aucun échange d'une seule pièce ne fait mieux", simple); }
  { const o = Object.values(S.objets)[0]; o.q = 1; ajouter(M.etoile, 1); ajouter(M.coeur, 2); const st = Object.keys(o.jets)[0], a = (o.jets[st] = 0.5, valeurLigne(o, st));
    verifier('éveiller renforce une seule fois', eveiller(o) && valeurLigne(o, st) > a && !eveiller(o)); verifier('sublimer monte la qualité contre un éclat', sublimer(o) && o.q === 2 && !sublimer(o)); }
})()`);
