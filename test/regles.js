/* Vérifications rapides des règles : node test/regles.js */
global.verifier = (nom, ok) => { console.log((ok ? 'ok   ' : 'ÉCHEC ') + nom); if (!ok) process.exitCode = 1; };
require('./charger')(`
(() => {
  S = nouvellePartie(0); hasard = () => 0.5;
  verifier('une forge paye puis équipe la pièce', lancerForge(0, 'arme') && S.metal.fer === 20 && (avancer(MIN), S.heros[0].gear.arme === 1));
  verifier('un plan inconnu ne se forge pas', !lancerForge(1, 'arme'));
  verifier('les jets restent entre 60 et 100 % du budget', valeurLigne(S.objets[1], 'feu', 0) === 5 && valeurLigne(S.objets[1], 'feu', 1) === 8);
  const nue = force([0, 1], 2), jauge = statsHeros(0); jauge.rGivre = 60;
  verifier('un seuil manqué écrase la force', nue.r === 0 && nue.brute > 0 && force([0], 2, 0, { 0: jauge }).r === force([0], 2, 0, { 0: jauge }).brute);
  hasard = () => 0; partir(0, 0, [0, 1], true, S.t); const t0 = S.t; avancer(t0 + 48 * HEURE);
  verifier("l'enchaînement s'arrête après la limite d'absence", S.exp.length === 0 && S.victoires[0] * 18 * SEC < 13 * HEURE && S.victoires[0] > 100);
  verifier('la victoire ouvre le donjon suivant et donne des plans', S.ouvert === 2 && plansManquants(0).length === 0 && plusMax() === 3);
  S.heros[0].niv = 60; verifier("un héros trop fort n'apprend presque plus rien", freinXp(0, 0, 0) === 0.05);
})()`);
