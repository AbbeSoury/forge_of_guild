/* Calcule FORCE : chaque donjon est réglé sur l'équipe qu'on est censé avoir en y arrivant. Copier la sortie dans js/data.js. */
require('./charger')(`
(() => {
  /* [niveau, panoplie, renforcement, taille d'équipe, marge] */
  const REF = [[1, 0, 0, 2, .62], [5, 0, 2, 3, 1], [10, 2, 1, 3, 1], [16, 3, 2, 3, 1.02], [23, 4, 3, 3, 1.04], [31, 5, 4, 3, 1.06], [40, 6, 5, 3, 1.08], [50, 7, 6, 3, 1.1]];
  S = nouvellePartie(0); S.heros.push(nouveauHeros());
  const out = REF.map(([niv, set, plus, n, marge], d) => {
    const eq = [0, 1, 2].slice(0, n), rempl = {}, el = DONJONS[d].faible;
    const slots = d === 0 ? ['arme'] : Object.keys(SLOTS);
    eq.forEach((h) => { const p = (niv - 1) * PTS_NIVEAU; S.heros[h] = { ...nouveauHeros(), niv, alloc: { vie: p / 2, [el]: p / 2 } };
      rempl[h] = statsHeros(h, Object.fromEntries(slots.map((slot) => [slot, { set, slot, plus, jets: Object.fromEntries(lignes(set, slot).map((s) => [s, .5])) }]))); });
    FORCE.length = 0; const f = force(eq, d, 0, rempl);
    const s = f.seuils.map((x) => x.s + ' ' + x.a + '/' + x.v).join(', ');
    console.error(d, 'seuils :', s || 'aucun');
    return { pv: Math.round(f.detail.reduce((a, x) => a + x.v, 0) * marge), att: Math.round(f.detail.reduce((a, x) => a + x.pv, 0) * marge) };
  });
  console.log('const FORCE = [' + out.map((x) => '{ pv: ' + x.pv + ', att: ' + x.att + ' }').join(', ') + '];');
})()`);
