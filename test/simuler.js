/* Simule un joueur jusqu'au dernier donjon pour vérifier la courbe de progression.
   Usage : node test/simuler.js [visites par jour] [graine] [jours au maximum] [jours joués après la citadelle, pour les poinçons] */
const [visites = '5', graine = '1', max = '120', apres = '0'] = process.argv.slice(2);
require('./charger')(`
(() => {
  let g = ${+graine} * 7919; hasard = () => { g = (g * 1664525 + 1013904223) % 4294967296; return g / 4294967296; };
  const VIS = ${+visites}, APRES = ${+apres} * 24 * HEURE, FIN = DONJONS.length - 1; let t = 0, fini = 0; S = nouvellePartie(0); avancer(1); const jalons = [], poses = [];
  const txt = (ms) => ms < HEURE ? Math.round(ms / MIN) + ' min' : ms < 48 * HEURE ? (ms / HEURE).toFixed(1) + ' h' : (ms / HEURE / 24).toFixed(1) + ' j';
  const actifs = () => S.heros.map((_, i) => i).slice(0, 3), rang = (o) => SETS[o.set].rang, somme = (l) => l.reduce((a, b) => a + b, 0), porte = (h, slot) => S.objets[S.heros[h].gear[slot]];
  const B = { facons: {}, or: 0, commandes: 0, lentes: 0, forges: 0, sublimes: 0, eveils: 0, tenues: 0, melees: 0, comps: [] };
  /* Chercher une tenue est long : on ne recommence que si le stock, le donjon ou les pièces en route ont changé. */
  const vus = {};
  const equiper = (d, m = 0) => {
    const cle = [S.exp.length ? S.exp[0].pieces : '', Object.values(S.objets).map((o) => o.id + '.' + (o.plus >> 2) + o.q), S.heros.map((h) => h.niv >> 3)].join(), v = vus[d + '.' + m];
    if (v && v.cle === cle) { actifs().forEach((h, i) => { S.heros[h].gear = { ...v.gear[i] }; }); return; }
    actifs().forEach((h) => equiperVite(h, d, m, 'force', actifs())); vus[d + '.' + m] = { cle, gear: actifs().map((h) => ({ ...S.heros[h].gear })) };
  };
  /* Le joueur choisit la façon qui aide le plus l'aventurier dans le donjon visé. */
  const facon = (h, set, slot, type, d) => {
    const l = faconsPossibles(set, slot, type), jets = Object.fromEntries(lignes(set, slot).map((s) => [s, .5])); if (!faconsOuvertes() || l.length < 2) return 'equilibree';
    const note = (k) => noteTenue(actifs(), d, 0, h, { ...tenue(h), [slot]: { set, slot, type, facon: k, plus: 2, jets } }); return l.map((k) => [note(k), k]).sort((a, b) => b[0] - a[0])[0][1];
  };
  /* Il forge lentement ce qui sera fini à son retour, le reste vite. */
  const forger = (set, slot, type, k, ecart) => {
    const lent = lenteOuverte() && somme(S.file.map((f) => f.besoin - f.fait)) + tempsForge(set, slot, true) <= ecart; if (!lancerForge(set, slot, type, { facon: k, lent })) return false;
    B.forges++; if (lent) B.lentes++; return true;
  };
  /* Il livre ce qu'il a, puis forge ce qui manque s'il lui reste trois fois le coût. Une seule commande peut attendre la série suivante. */
  const commandes = (ecart) => {
    for (let i = S.commandes.liste.length - 1; i >= 0; i--) {
      const c = S.commandes.liste[i]; let o = piecesCommande(c)[0];
      if (!o && c.but === 'plus') { o = libres(c.slot).find((x) => cessible(x) && x.set === c.set && x.type === c.type); while (o && o.plus < c.val && peutPayer(coutPlus(o))) { payer(coutPlus(o)); o.plus++; } if (o && o.plus < c.val) o = null; }
      if (o) { const gain = livrer(i, o.id); B.commandes += gain.or || 0; continue; }
      const attend = S.file.filter((f) => f.set === c.set && f.slot === c.slot && f.type === c.type && (c.but !== 'facon' || f.facon === c.val)).length, triple = Object.fromEntries(Object.entries(coutForge(c.set, c.slot)).map(([k, v]) => [k, 3 * v]));
      if (attend < (c.but === 'qualite' ? 2 : 1) && S.file.length < fileMax() && peutPayer(triple) && forger(c.set, c.slot, c.type, c.but === 'facon' ? c.val : undefined, ecart) && !S.commandes.liste.some((x) => x.garde)) garderCommande(i);
    }
  };
  /* À chaque choix ouvert, il prend la compétence qui aide le plus son équipe dans le donjon visé. Trop forte ou trop faible, l'équipe est ramenée à la force où un choix se voit. */
  const competences = (d) => actifs().forEach((h) => COMP_NIVEAUX.forEach((niv, rang) => {
    const H = S.heros[h]; if (H.niv < niv || H.comp[rang]) return; const f0 = estimer(actifs(), d), c = .97 / f0.r;
    const note = (cle) => { const garde = H.comp; H.comp = garde.map((x, i) => (i === rang ? cle : x)); const { eq, plus } = estimer(actifs(), d).combat; H.comp = garde; return mesurer(eq.map((x) => x.map((v) => v * c)), plus); };
    const cle = optionsComp(h)[rang].options.map((o) => [note(o.cle), o.cle]).sort((a, b) => b[0] - a[0])[0][1]; if (choisirComp(h, rang, cle)) B.comps.push([rang, def(h).n + ' ' + COMPETENCES[cle].n]);
  }));
  let ciblePts = 0;
  const jouer = (ecart) => {
    const eq = actifs(), vaincu = !!S.victoires[FIN], poincon = vaincu && !maitreGuilde() ? prochainPoincon() : -1, cible = poincon >= 0 ? poincon : S.ouvert - 1, haut = vaincu ? GRANDES - 1 : cible;
    S.equipe = eq;
    for (const k of ['bureau', 'cartes', 'foyer', 'enclume', 'biblio', 'terrain', 'comptoir', 'outils', 'etabli']) while (am(k) < AMELIOS[k].max && !(k === 'bureau' && am(k)) && k !== 'cartes' && peutPayer(AMELIOS[k].cout(am(k)))) { payer(AMELIOS[k].cout(am(k))); S.am[k] = am(k) + 1; garnirBureau(t); }
    if (S.heros.length < 3) { const i = S.recrues.liste.findIndex((c) => S.or >= prixCandidat(c)); if (i >= 0) recruter(i); }
    if (cible !== ciblePts) { ciblePts = cible; eq.forEach((h) => { const H = S.heros[h], c = coutReset(h); if (peutPayer(c)) { payer(c); H.pts = (H.niv - 1) * PTS_NIVEAU; H.alloc = {}; } }); }
    eq.forEach((h) => { const H = S.heros[h], el = DONJONS[cible].faible; while (H.pts > 0) { const s = H.pts % 2 ? 'vie' : el; H.alloc[s] = (H.alloc[s] || 0) + 1; H.pts--; } });
    competences(cible); commandes(ecart);
    /* fondre les vieilles pièces, sauf celles qu'une commande attend ou qui sont en route */
    const garde = {}, vieux = libres().filter((o) => cessible(o) && !S.commandes.liste.some((c) => c.set === o.set && c.slot === o.slot)).sort((a, b) => rang(b) - rang(a) || b.q - a.q).filter((o) => { const k = o.slot + o.type + (o.set < GRANDES); return rang(o) < haut - 2 || (garde[k] = (garde[k] || 0) + 1) > 3; }).map((o) => o.id); if (vieux.length) ceder(vieux, true);
    equiper(cible);
    const tous = Object.values(S.objets), veut = (h, slot, set) => !porte(h, slot) || rang(porte(h, slot)) < SETS[set].rang;
    eq.forEach((h) => { const type = def(h).arme; if (ARMES_TYPES[type].forge) return; for (let set = Math.min(haut, GRANDES - 1); set >= Math.max(0, haut - 2); set--) if (S.boutique.armes[type][set] && !tous.some((x) => x.type === type && x.set >= set) && acheterArme(type, set)) break; });
    /* forger la meilleure panoplie connue, les petites pour l'amulette et la ceinture, puis renforcer */
    for (const set of [haut, haut - 1, GRANDES + haut - 1, GRANDES + haut - 2]) if (SETS[set] && (set < GRANDES ? set >= 0 : haut > 0)) for (const slot of set < GRANDES ? GRANDE : ['amulette', 'ceinture']) for (const type of slot === 'arme' ? Object.keys(ARMES_TYPES) : [undefined]) if (forgeable(set, slot)) {
      const qui = eq.filter((h) => (!type || def(h).arme === type) && veut(h, slot, set)); let deja = S.file.filter((f) => f.slot === slot && f.type === type && rang(f) >= SETS[set].rang).length + libres(slot).filter((o) => o.type === type && rang(o) >= SETS[set].rang).length;
      for (const h of qui.slice(deja)) { const k = facon(h, set, slot, type, cible); if (!forger(set, slot, type, k, ecart)) break; B.facons[k] = (B.facons[k] || 0) + 1; }
    }
    for (let n = 0; n < 12; n++) for (const h of eq) for (const id of Object.values(S.heros[h].gear)) { const o = S.objets[id]; if (rang(o) >= haut - 1 && o.plus === n && o.plus < plusMax() && peutPayer(coutPlus(o))) { payer(coutPlus(o)); o.plus++; } }
    /* éclats et cœurs sur les pièces récentes */
    for (const h of eq) for (const id of Object.values(S.heros[h].gear)) { const o = S.objets[id]; if (rang(o) >= haut - 1) { if (eveiller(o)) B.eveils++; const q = o.q; while (sublimer(o)); if (o.q === 4 && q < 4) B.sublimes++; } }
    /* Comme dans le jeu, une équipe en route ne se rappelle pas : au mieux, elle n'enchaîne plus. */
    let d = cible, m; const reussite = (x = 0) => estimer(eq, d, x).chance;
    if (vaincu) {
      /* le prochain poinçon s'il est à portée, sinon le donjon le plus haut qu'on tient bien, pour s'équiper */
      m = S.menace[d]; equiper(d, m);
      if (poincon < 0 || reussite(m) < .5) { d = FIN; equiper(d); while (d > 0 && reussite() < .7) { d--; equiper(d); } m = S.menace[d]; while (m > 0 && reussite(m) < .85) m--; }
    } else {
      const manque = d > 0 && (plansManquants(d - 1).length > 1 || eq.some((h) => Object.values(S.heros[h].gear).filter((id) => rang(S.objets[id]) >= d).length < 3));
      if (reussite() < .5 || (manque && reussite() < .7)) { if (d) d--; equiper(d); while (d > 0 && reussite() < .6) { d--; equiper(d); } }
      m = S.menace[d]; while (m > 0 && reussite(m) < .85) m--;
    }
    S.exp.forEach((e) => { e.boucle = e.d === d && e.m === m; }); if (!S.exp.length) partir(d, m, eq, true, t);
  };
  const PASSAGES = VIS === 5 ? [0, 4, 9.5, 12, 13.5] : Array.from({ length: VIS }, (_, i) => (VIS < 5 ? 24 : 16) * i / VIS);
  let ouvert = 1;
  while (fini ? t < fini + APRES && !maitreGuilde() : t < ${+max} * 24 * HEURE) {
    const j = t % (24 * HEURE), actif = t < HEURE || (VIS >= 5 && j > 11.9 * HEURE && j < 13 * HEURE), n = PASSAGES.map((x) => x * HEURE).find((x) => x > j + 1000), retour = n === undefined ? 24 * HEURE - j : n - j;
    jouer(actif ? 0 : retour);
    const suite = Math.min(...S.exp.map((e) => e.fin), S.file.length ? t + S.file[0].besoin - S.file[0].fait : 1 / 0);
    t = actif ? Math.max(t + 20000, suite + 1) : t + retour; /* sessions actives */
    const R = avancer(t); B.or += R.gains.or || 0; if (R.poincons.length) poses.push(nbPoincons() + ': ' + txt(t));
    if (S.ouvert > ouvert || (S.victoires[FIN] && !fini)) { ouvert = S.ouvert; if (S.victoires[FIN]) fini = t; actifs().forEach((h) => { const { n } = bonusSet(tenue(h)); B.tenues++; if (!Object.keys(n).some((k) => k < GRANDES && n[k] > 4)) B.melees++; }); jalons.push((fini ? 'FIN' : S.ouvert) + ': ' + txt(t) + ' niv ' + actifs().map((h) => S.heros[h].niv).join('/') + ' +' + plusMax()); if (fini && !APRES) break; }
  }
  const total = somme(Object.values(B.facons)) || 1;
  console.log(VIS + ' visites, ' + actifs().map((h) => def(h).job).join(', ') + ' | ' + jalons.join(' | ') + (fini ? '' : ' ... pas fini à ' + txt(t) + ' ' + JSON.stringify([S.or, S.metal, S.mats, S.am, S.heros.map((h) => h.niv), estimer(actifs(), S.ouvert - 1)])));
  console.log('  façons ' + Object.entries(B.facons).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(100 * v / total) + ' %').join(', ') + ' | ' + B.forges + ' forges, ' + B.lentes + ' lentes, établi ' + am('etabli') + ' | ' + S.bilan.livrees + ' commandes, ' + Math.round(100 * B.commandes / (B.or + B.commandes)) + " % de l'or | chefs-d'œuvre : " + S.bilan.chefs + ' forgés, ' + B.sublimes + ' sublimés, ' + actifs().flatMap((h) => Object.values(tenue(h))).filter((o) => o.q === 4).length + ' portés | ' + B.eveils + ' éveils, ' + actifs().flatMap((h) => Object.values(tenue(h))).filter((o) => o.eveil).length + ' portés | tenues mêlées ' + Math.round(100 * B.melees / (B.tenues || 1)) + ' %');
  console.log('  compétences : ' + (B.comps.map(([rang, t]) => t + ' (' + COMP_NIVEAUX[rang] + ')').join(', ') || 'aucune'));
  if (APRES) { const x = force(actifs(), FIN, 4); console.log('  poinçons ' + (poses.join(' | ') || 'aucun') + ' | citadelle en menace 4 : ' + Math.round(100 * x.chance) + ' % avec ' + nbPoincons()); }
})()`);
