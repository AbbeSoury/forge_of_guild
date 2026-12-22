/* Calcule FORCE et les statistiques indispensables : chaque donjon est réglé sur l'équipe qu'on est censé avoir en y arrivant.
   "node test/calibrer.js ecrire" met js/data.js à jour. */
const res = require('./charger')(`
(() => {
  /* [renforcement, taille d'équipe, marge] ; la panoplie attendue est celle du boss précédent */
  const REF = [[0, 2, .62], [0, 3, .8], [1, 3, 1], [1, 3, 1], [1, 3, 1], [2, 3, 1.02], [2, 3, 1.02], [3, 3, 1.03], [3, 3, 1.04], [4, 3, 1.05], [5, 3, 1.06], [5, 3, 1.08], [6, 3, 1.09], [7, 3, 1.1], [8, 3, 1.1], [9, 3, .95]];
  const PART = { rTerre: .77, rFeu: .77, rEau: .77, rAgilite: .77, precision: .76, critique: .79, vie: .7 };
  /* L'équipe de référence n'a aucun passif de classe : toute composition reste jouable. */
  Object.values(CLASSES).forEach((c) => { c.fx = () => {}; c.degats = 1; c.equipe = 0; });
  S = nouvellePartie(0); S.heros.push(nouveauHeros(HEROS[2])); FORCE.length = 0; const seuils = [];
  const force_ = REF.map(([plus, n, marge], d) => {
    const eq = [0, 1, 2].slice(0, n), rempl = {}, el = DONJONS[d].faible, niv = DONJONS[d].niv, slots = d === 0 ? ['arme'] : Object.keys(SLOTS);
    eq.forEach((h) => { const p = (niv - 1) * PTS_NIVEAU; Object.assign(S.heros[h], { niv, alloc: { vie: p / 2, [el]: p / 2 } });
      rempl[h] = statsHeros(h, Object.fromEntries(slots.map((slot) => [slot, { set: d, slot, plus, jets: Object.fromEntries(lignes(d, slot).map((s) => [s, .5])) }]).concat(d < 5 ? [] : ['amulette', 'ceinture'].map((slot) => [slot, { set: GRANDES + d - 2, slot, plus: 0, jets: Object.fromEntries(lignes(GRANDES + d - 2, slot).map((s) => [s, .4])) }])))); });
    seuils[d] = Object.fromEntries(Object.keys(DONJONS[d].seuils).map((s) => [s, Math.round(PART[s] * eq.reduce((a, h) => a + rempl[h][s], 0) / n)]));
    if (d === 2) seuils[d].vie = 60;
    const f = force(eq, d, 0, rempl);
    return { pv: Math.round(f.detail.reduce((a, x) => a + x.v, 0) * marge), att: Math.round(f.detail.reduce((a, x) => a + x.pv, 0) * marge) };
  });
  return { seuils, force: force_ };
})()`);
const lit = (o) => '{' + Object.entries(o).map(([k, v]) => ` ${k}: ${v}`).join(',') + (Object.keys(o).length ? ' }' : '}');
const fs = require('fs'), F = require('path').join(__dirname, '..', 'js', 'data.js'), avant = fs.readFileSync(F, 'utf8');
let i = 0;
const apres = avant.replace(/seuils: \{[^}]*\}/g, () => 'seuils: ' + lit(res.seuils[i++])).replace(/^const FORCE = .*$/m, 'const FORCE = [' + res.force.map(lit).join(', ') + '];');
if (process.argv[2] === 'ecrire') fs.writeFileSync(F, apres);
console.log(avant === apres ? 'js/data.js est à jour' : process.argv[2] === 'ecrire' ? 'js/data.js mis à jour' : 'js/data.js doit être recalculé : node test/calibrer.js ecrire');
res.seuils.forEach((s, d) => console.log(d, JSON.stringify(s), JSON.stringify(res.force[d])));
