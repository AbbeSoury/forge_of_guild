/* Vérifications rapides des règles : node test/regles.js */
global.verifier = (nom, ok) => { console.log((ok ? 'ok   ' : 'ÉCHEC ') + nom); if (!ok) process.exitCode = 1; };
require('./charger')(`
(() => {
  S = nouvellePartie(0); hasard = () => 0.5;
  verifier('une forge paye puis équipe la pièce', lancerForge(0, 'arme', 'marteau') && S.metal.fer === 20 && (avancer(MIN), S.heros[0].gear.arme === 1));
  verifier('un plan inconnu ne se forge pas', !lancerForge(1, 'arme', 'marteau'));
  verifier("un arc ne se forge pas, il s'achète", !lancerForge(0, 'arme', 'arc') && !!acheterArc(0) && S.heros[1].gear.arme === 2 && S.or === 35);
  verifier('un héros ne porte que l\\'arme de sa classe', peutPorter(1, S.objets[2]) && !peutPorter(0, S.objets[2]) && !peutPorter(1, S.objets[1]));
  verifier('acheter puis revendre fait perdre de l\\'or', Object.keys(PRIX).every((k) => prixVente(k) < PRIX[k]));
  verifier('acheter les matériaux pour forger et revendre fait perdre de l\\'or', SETS.every((_, set) => Object.keys(SLOTS).every((slot) => prixObjet({ set, slot, plus: 0, jets: { a: 1 } }) < Object.entries(coutForge(set, slot)).reduce((a, [k, v]) => a + PRIX[k] * v, 0))));
  verifier('une vente peut être annulée', (() => { ranger({ set: 0, slot: 'arme', type: 'lance', plus: 0, jets: { feu: .5 } }); const or = S.or; return vendreObjet(3) && S.or > or && !S.objets[3] && racheter() && S.or === or && !!S.objets[3]; })());
  verifier('une pièce portée ne se vend pas', !vendreObjet(1));
  { const v = { v: 2, t: 0, objets: { 1: { id: 1, slot: 'arme', jets: { foudre: 0.7, rGivre: 0.2 } }, 2: { id: 2, slot: 'arme' }, 3: { id: 3, slot: 'heaume' } }, heros: [{ gear: {}, alloc: { givre: 3 } }, { gear: { arme: 1 } }], file: [{ slot: 'arme' }] }; migrer(v);
    verifier('une ancienne partie est convertie', v.v === 3 && v.objets[1].type === 'arc' && v.objets[2].type === 'epee' && !v.objets[3].type && v.file[0].type === 'epee' && !!v.boutique && v.objets[1].jets.agilite === 0.7 && v.objets[1].jets.rEau === 0.2 && v.heros[0].alloc.eau === 3); }
  verifier('les jets restent entre 60 et 100 % du budget', valeurLigne(S.objets[1], 'feu', 0) === 5 && valeurLigne(S.objets[1], 'feu', 1) === 8);
  const nue = force([0, 1], 2), jauge = statsHeros(0); jauge.rEau = 60;
  verifier('un seuil manqué écrase la force', nue.r === 0 && nue.brute > 0 && force([0], 2, 0, { 0: jauge }).r === force([0], 2, 0, { 0: jauge }).brute);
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
})()`);
