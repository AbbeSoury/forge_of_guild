/* Calcule COURBE, FORCE, COMPENSE, COMPENSE_ECHO et les statistiques indispensables : chaque donjon est réglé sur l'équipe qu'on est censé avoir en y arrivant.
   "node test/calibrer.js ecrire" met js/data.js à jour. */
const res = require('./charger')(`
(() => {
  /* Réussite selon la force, sur 20 000 combats par point ; la composition de l'équipe la change peu (voir test/regles.js). */
  COURBE.length = 0; for (let r = 0.7; COURBE[COURBE.length - 1] !== 1; r += 0.05) { let n = 0; for (let g = 0; g < 20000; g++) if (combattre([1, 2, 3].map(() => [r / 3, r / 3, r / 3]), g * 7919).gagne) n++; COURBE.push(COURBE.length ? n >= 19980 ? 1 : Math.round(n / 200) / 100 : 0); }
  /* [renforcement, taille d'équipe, marge, part des statistiques indispensables si ce n'est pas PART] ; la tenue attendue : les cinq
     pièces du boss précédent, plus l'amulette et la ceinture d'une petite panoplie un peu plus ancienne */
  const REF = [[0, 2, .75], [0, 3, .765], [1, 3, 1.18], [1, 3, 1.3, .95], [1, 3, 1.32, .95], [2, 3, 1.05], [2, 3, 1.06], [3, 3, 1.06], [3, 3, 1.08], [4, 3, 1.11], [5, 3, 1.12], [5, 3, 1.14], [6, 3, 1.16], [7, 3, 1.12], [8, 3, 1.1], [9, 3, .94]];
  const PART = { rTerre: .77, rFeu: .77, rEau: .77, rAgilite: .77, precision: .76, critique: .79, vie: .7 };
  /* L'équipe de référence n'a aucun passif de classe : toute composition reste jouable. */
  Object.values(CLASSES).forEach((c) => { c.fx = () => {}; c.degats = 1; c.equipe = 0; });
  S = nouvellePartie(0); S.heros.push(nouveauHeros(HEROS[2])); FORCE.length = 0; const seuils = [], compense = [], echo = [];
  const force_ = REF.map(([plus, n, marge, part], d) => {
    const eq = [0, 1, 2].slice(0, n), rempl = {}, el = DONJONS[d].faible, niv = DONJONS[d].niv, petite = GRANDES + Math.max(0, d - 2), slots = d === 0 ? ['arme'] : GRANDE;
    eq.forEach((h) => { const p = (niv - 1) * PTS_NIVEAU; Object.assign(S.heros[h], { niv, alloc: { vie: p / 2, [el]: p / 2 } });
      rempl[h] = statsHeros(h, Object.fromEntries(slots.map((slot) => [slot, { set: d, slot, plus, jets: Object.fromEntries(lignes(d, slot).map((s) => [s, .5])) }]).concat(d ? ['amulette', 'ceinture'].map((slot) => [slot, { set: petite, slot, plus: 0, jets: Object.fromEntries(lignes(petite, slot).map((s) => [s, .4])) }]) : []))); });
    seuils[d] = Object.fromEntries(Object.keys(DONJONS[d].seuils).map((s) => [s, Math.round((part || PART[s]) * eq.reduce((a, h) => a + rempl[h][s], 0) / n)]));
    if (d === 2) seuils[d].vie = 60;
    const f = force(eq, d, 0, rempl);
    const F = { pv: Math.round(f.frappe * marge), att: Math.round(f.detail.reduce((a, x) => a + x.pv, 0) * marge) };
    /* COMPENSE : la même équipe, mise à la force où elle gagne une fois sur deux sans mécanique, doit encore gagner une fois sur deux avec, grâce à k. 1 au moins. */
    const base = f.detail.map((x) => [x.mob.v / F.pv, x.boss.v / F.pv, x.pv / F.att]), gagne = (c, plus) => { let v = 0; for (let g = 0; g < 4000; g++) if (combattre(base.map((x) => x.map((y) => y * c)), g * 7919, plus, true).gagne) v++; return v / 4000; };
    const moitie = (a, b, ok) => { for (let i = 0; i < 11; i++) { const x = (a + b) / 2; if (ok(x)) b = x; else a = x; } return (a + b) / 2; };
    const c = moitie(.2, 3, (x) => gagne(x) >= .5), compenser = (boss) => (gagne(c, { ...boss, k: 1 }) >= .5 ? 1 : Math.round(100 * moitie(1, 3, (k) => gagne(c, { ...boss, k }) >= .5)) / 100); compense[d] = compenser(f.combat.plus);
    /* COMPENSE_ECHO : pareil pour chaque règle d'écho, avec l'équipe du rang 10 face au donjon 10. Les huit premières semaines donnent les huit règles. */
    if (d === 10) { S.ouvert = d + 2; ECHOS.forEach((_, num) => { S.semaine = { num, d, fait: 0 }; echo[regleEcho(num)] = compenser(force(eq, ECHO, 0, rempl).combat.plus); }); }
    return F;
  });
  return { seuils, force: force_, courbe: COURBE, compense, echo };
})()`);
const lit = (o) => '{' + Object.entries(o).map(([k, v]) => ` ${k}: ${v}`).join(',') + (Object.keys(o).length ? ' }' : '}');
const fs = require('fs'), F = require('path').join(__dirname, '..', 'js', 'data.js'), avant = fs.readFileSync(F, 'utf8');
let i = 0;
const apres = avant.replace(/seuils: \{[^}]*\}/g, () => 'seuils: ' + lit(res.seuils[i++])).replace(/^const FORCE = .*$/m, 'const FORCE = [' + res.force.map(lit).join(', ') + '];').replace(/^const COMPENSE = .*$/m, 'const COMPENSE = [' + res.compense.join(', ') + '];')
  .replace(/^const COMPENSE_ECHO = .*$/m, 'const COMPENSE_ECHO = [' + res.echo.join(', ') + '];').replace(/^const COURBE = .*$/m, 'const COURBE = [' + res.courbe.join(', ') + '];');
if (process.argv[2] === 'ecrire') fs.writeFileSync(F, apres);
console.log(avant === apres ? 'js/data.js est à jour' : process.argv[2] === 'ecrire' ? 'js/data.js mis à jour' : 'js/data.js doit être recalculé : node test/calibrer.js ecrire');
res.seuils.forEach((s, d) => console.log(d, JSON.stringify(s), JSON.stringify(res.force[d]), 'compense', res.compense[d]));
console.log('réussite', res.courbe.join(' '));
console.log('compense des échos', res.echo.join(' '));
