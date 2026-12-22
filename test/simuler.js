/* Simule un joueur jusqu'au dernier donjon pour vérifier la courbe de progression.
   Usage : node test/simuler.js [visites par jour] [graine] [jours au maximum] */
const [visites = '5', graine = '1', max = '120'] = process.argv.slice(2);
require('./charger')(`
(() => {
  let g = ${+graine} * 7919; hasard = () => { g = (g * 1664525 + 1013904223) % 4294967296; return g / 4294967296; };
  const VIS = ${+visites}, FIN = DONJONS.length - 1; let t = 0; S = nouvellePartie(0); avancer(1); const jalons = [];
  const txt = (ms) => ms < HEURE ? Math.round(ms / MIN) + ' min' : ms < 48 * HEURE ? (ms / HEURE).toFixed(1) + ' h' : (ms / HEURE / 24).toFixed(1) + ' j';
  const actifs = () => S.heros.map((_, i) => i).slice(0, 3), rang = (o) => SETS[o.set].rang;
  const equiper = (d) => actifs().forEach((h) => equiperVite(h, d));
  let ciblePts = 0;
  const jouer = () => {
    const cible = S.ouvert - 1, eq = actifs();
    S.equipe = eq;
    for (const k of ['bureau', 'cartes', 'foyer', 'enclume', 'biblio', 'terrain', 'comptoir', 'outils', 'etabli']) while (am(k) < AMELIOS[k].max && !(k === 'bureau' && am(k)) && k !== 'cartes' && peutPayer(AMELIOS[k].cout(am(k)))) { payer(AMELIOS[k].cout(am(k))); S.am[k] = am(k) + 1; garnirBureau(t); }
    if (S.heros.length < 3) { const i = S.recrues.liste.findIndex((c) => S.or >= prixCandidat(c)); if (i >= 0) recruter(i); }
    if (cible !== ciblePts) { ciblePts = cible; eq.forEach((h) => { const H = S.heros[h], c = coutReset(h); if (peutPayer(c)) { payer(c); H.pts = (H.niv - 1) * PTS_NIVEAU; H.alloc = {}; } }); }
    eq.forEach((h) => { const H = S.heros[h], el = DONJONS[cible].faible; while (H.pts > 0) { const s = H.pts % 2 ? 'vie' : el; H.alloc[s] = (H.alloc[s] || 0) + 1; H.pts--; } });
    equiper(cible);
    for (const o of libres()) if (rang(o) < cible - 2 || libres(o.slot).filter((x) => rang(x) >= rang(o)).length > 6) { for (const [k, v] of Object.entries(gainFonte(o))) ajouter(k, v); delete S.objets[o.id]; }
    const tous = Object.values(S.objets), veut = (h, slot, set) => !S.objets[S.heros[h].gear[slot]] || rang(S.objets[S.heros[h].gear[slot]]) < SETS[set].rang;
    eq.forEach((h) => { const type = def(h).arme; if (ARMES_TYPES[type].forge) return; for (let set = Math.min(cible, GRANDES - 1); set >= Math.max(0, cible - 2); set--) if (S.boutique.armes[type][set] && !tous.some((x) => x.type === type && x.set >= set) && acheterArme(type, set)) break; });
    /* forger la meilleure panoplie connue, les petites pour l'amulette et la ceinture, puis renforcer */
    for (const set of [cible, cible - 1, GRANDES + cible - 1, GRANDES + cible - 2]) if (SETS[set] && SETS[set].rang >= 0 && (set < GRANDES ? set >= 0 : set >= GRANDES)) for (const slot of set < GRANDES ? GRANDE : ['amulette', 'ceinture']) for (const type of slot === 'arme' ? Object.keys(ARMES_TYPES) : [undefined]) if (forgeable(set, slot)) {
      let besoin = eq.filter((h) => (!type || def(h).arme === type) && veut(h, slot, set)).length - S.file.filter((f) => f.slot === slot && f.type === type && rang(f) >= SETS[set].rang).length - libres(slot).filter((o) => o.type === type && rang(o) >= SETS[set].rang).length;
      while (besoin-- > 0 && S.file.length < fileMax() && lancerForge(set, slot, type));
    }
    for (let n = 0; n < 12; n++) for (const h of eq) for (const id of Object.values(S.heros[h].gear)) { const o = S.objets[id]; if (rang(o) >= cible - 1 && o.plus === n && o.plus < plusMax() && peutPayer(coutPlus(o))) { payer(coutPlus(o)); o.plus++; } }
    /* éclats et cœurs sur les pièces récentes */
    for (const h of eq) for (const id of Object.values(S.heros[h].gear)) { const o = S.objets[id]; if (rang(o) >= cible - 1) { eveiller(o); while (sublimer(o)); } }
    /* Comme dans le jeu, une équipe en route ne se rappelle pas : au mieux, elle n'enchaîne plus. */
    {
      let d = cible; const manque = d > 0 && (plansManquants(d - 1).length > 1 || eq.some((h) => Object.values(S.heros[h].gear).filter((id) => rang(S.objets[id]) >= d).length < 3));
      if (estimer(eq, d).chance < .5 || (manque && estimer(eq, d).chance < .7)) { if (d) d--; equiper(d); while (d > 0 && estimer(eq, d).chance < .6) { d--; equiper(d); } }
      let m = S.menace[d]; while (m > 0 && estimer(eq, d, m).chance < .85) m--;
      S.exp.forEach((e) => { e.boucle = e.d === d && e.m === m; }); if (!S.exp.length) partir(d, m, eq, true, t);
    }
  };
  let ouvert = 1;
  while (!S.victoires[FIN] && t < ${+max} * 24 * HEURE) {
    jouer();
    const suite = Math.min(...S.exp.map((e) => e.fin), S.file.length ? t + S.file[0].besoin - S.file[0].fait : 1 / 0), j = t % (24 * HEURE);
    if (t < HEURE || (VIS >= 5 && j > 11.9 * HEURE && j < 13 * HEURE)) t = Math.max(t + 20000, suite + 1); /* sessions actives */
    else { const pts = VIS === 5 ? [0, 4, 9.5, 12, 13.5] : Array.from({ length: VIS }, (_, i) => (VIS < 5 ? 24 : 16) * i / VIS), n = pts.map((x) => x * HEURE).find((x) => x > j + 1000); t += n === undefined ? 24 * HEURE - j : n - j; }
    avancer(t);
    if (S.ouvert > ouvert || S.victoires[FIN]) { ouvert = S.ouvert; jalons.push((S.victoires[FIN] ? 'FIN' : S.ouvert) + ': ' + txt(t) + ' niv ' + actifs().map((h) => S.heros[h].niv).join('/') + ' +' + plusMax()); }
  }
  console.log(VIS + ' visites, ' + actifs().map((h) => def(h).job).join(', ') + ' | ' + jalons.join(' | ') + (S.victoires[FIN] ? '' : ' ... pas fini à ' + txt(t) + ' ' + JSON.stringify([S.or, S.metal, S.mats, S.am, S.heros.map((h) => h.niv), estimer(actifs(), S.ouvert - 1)])));
})()`);
