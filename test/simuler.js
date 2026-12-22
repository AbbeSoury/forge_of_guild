/* Simule un joueur du début jusqu'au dragon pour vérifier la courbe de progression.
   Usage : node test/simuler.js [visites par jour] [graine] */
const [visites = '5', graine = '1'] = process.argv.slice(2);
require('./charger')(`
(() => {
  let g = ${+graine} * 7919; hasard = () => { g = (g * 1664525 + 1013904223) % 4294967296; return g / 4294967296; };
  const VIS = ${+visites}; let t = 0; S = nouvellePartie(0); const jalons = [], arcs = [];
  const txt = (ms) => ms < HEURE ? Math.round(ms / MIN) + ' min' : ms < 48 * HEURE ? (ms / HEURE).toFixed(1) + ' h' : (ms / HEURE / 24).toFixed(1) + ' j';
  const actifs = () => S.heros.map((_, i) => i).slice(0, 3);
  /* équiper ce qui améliore le plus la force contre le donjon d */
  const equiper = (d) => {
    const eq = actifs();
    for (let tour = 0; tour < 3; tour++) for (const h of eq) for (const slot in SLOTS) for (const o of libres(slot).filter((x) => peutPorter(h, x))) {
      const r0 = force(eq, d).r, av = S.heros[h].gear[slot]; S.heros[h].gear[slot] = o.id;
      if (force(eq, d).r <= r0) { if (av === undefined) delete S.heros[h].gear[slot]; else S.heros[h].gear[slot] = av; }
    }
  };
  let ciblePts = 0;
  const jouer = () => {
    const cible = S.ouvert - 1, eq = actifs();
    for (const k of ['dortoir', 'foyer', 'enclume', 'biblio', 'terrain', 'comptoir', 'outils']) while (am(k) < AMELIOS[k].max && (k !== 'dortoir' || S.heros.length < 3) && peutPayer(AMELIOS[k].cout(am(k)))) { payer(AMELIOS[k].cout(am(k))); S.am[k] = am(k) + 1; if (k === 'dortoir') S.heros.push(nouveauHeros()); }
    if (cible !== ciblePts) { ciblePts = cible; eq.forEach((h) => { const H = S.heros[h], c = coutReset(h); if (peutPayer(c)) { payer(c); H.pts = (H.niv - 1) * PTS_NIVEAU; H.alloc = {}; } }); }
    eq.forEach((h) => { const H = S.heros[h], el = DONJONS[cible].faible; while (H.pts > 0) { const s = H.pts % 2 ? 'vie' : el; H.alloc[s] = (H.alloc[s] || 0) + 1; H.pts--; } });
    equiper(cible);
    for (const o of libres()) if (o.set < cible - 2 || (o.set === cible - 2 && libres(o.slot).filter((x) => x.set === o.set).length > 3)) { for (const [k, v] of Object.entries(gainFonte(o))) ajouter(k, v); delete S.objets[o.id]; }
    /* arc de l'archer : seulement à la boutique */
    for (let set = Math.min(cible, 8); set >= 0; set--) { const o = S.objets[S.heros[1].gear.arme]; if (S.boutique.arcs[set] && !Object.values(S.objets).some((x) => x.type === 'arc' && x.set >= set) && S.or >= PRIX_ARC[set] && acheterArc(set)) arcs.push(set); }
    /* forger la meilleure panoplie connue, puis renforcer */
    for (let set = Math.min(cible, 8); set >= Math.max(0, cible - 1); set--) for (const slot in SLOTS) for (const type of slot === 'arme' ? ['marteau', 'lance'] : [undefined]) if (forgeable(set, slot)) {
      const deja = S.file.filter((f) => f.slot === slot && f.type === type && f.set >= set).length;
      let besoin = eq.filter((h) => { if (type && HEROS[h].arme !== type) return false; const o = S.objets[S.heros[h].gear[slot]]; return !o || o.set < set; }).length - deja;
      while (besoin-- > 0 && S.file.length < 6 && lancerForge(set, slot, type));
    }
    for (let n = 0; n < 9; n++) for (const h of eq) for (const id of Object.values(S.heros[h].gear)) { const o = S.objets[id]; if (o.set >= cible - 1 && o.plus === n && o.plus < plusMax() && peutPayer(coutPlus(o))) { payer(coutPlus(o)); o.plus++; } }
    S.exp = S.exp.filter((e) => !e.boucle || false);
    if (!S.exp.length) {
      let d = cible; const manque = d > 0 && (plansManquants(d - 1).length > 1 || eq.some((h) => Object.values(S.heros[h].gear).filter((id) => S.objets[id].set >= d).length < 3));
      if (force(eq, d).chance < .5 || (manque && force(eq, d).chance < .9)) { if (d) d--; equiper(d); while (d > 0 && force(eq, d).chance < .6) { d--; equiper(d); } }
      let m = S.menace[d]; while (m > 0 && force(eq, d, m).chance < .85) m--;
      partir(d, m, eq, true, t);
    }
  };
  let ouvert = 1;
  while (!S.victoires[7] && t < 90 * 24 * HEURE) {
    jouer();
    const suite = Math.min(...S.exp.map((e) => e.fin), S.file.length ? t + S.file[0].besoin - S.file[0].fait : 1 / 0);
    const j = t % (24 * HEURE);
    if (t < HEURE || (VIS >= 5 && j > 11.9 * HEURE && j < 13 * HEURE)) t = Math.max(t + 5000, suite + 1); /* sessions actives */
    else { const pas = [2, 3, 7.1, 10, 12][0] * HEURE; const pts = VIS >= 5 ? [0, 4, 9.5, 12, 13.5] : [0, 12].slice(0, VIS); const n = pts.map((x) => x * HEURE).find((x) => x > j + 1000); t += n === undefined ? 24 * HEURE - j : n - j; }
    avancer(t);
    if (S.ouvert > ouvert || S.victoires[7]) { ouvert = S.ouvert; jalons.push((S.victoires[7] ? 'FIN' : 'donjon ' + S.ouvert) + ' ' + txt(t) + ' (niv ' + S.heros.slice(0, 3).map((h) => h.niv).join('/') + ', +max ' + plusMax() + ')'); }
  }
  console.log(VIS + ' visites, arcs achetés ' + arcs.join('') + ' : ' + jalons.join(' | ') + (S.victoires[7] ? '' : ' ... pas fini, or ' + S.or + ' ' + JSON.stringify([S.metal, S.mats, S.am, Object.keys(S.plans).length, S.heros.map((h) => h.niv), force(actifs(), S.ouvert - 1).r])));
})()`);
