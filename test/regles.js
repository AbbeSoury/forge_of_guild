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

  /* Version 4.1 : temps, sauvegarde, argent */
  { const essai = (pas) => { S = nouvellePartie(0); hasard = () => 0.5; S.heros.forEach((h) => { h.niv = 2; }); S.metal.fer = 100; lancerForge(0, 'arme', 'marteau'); S.file[0].besoin = HEURE; partir(0, 0, [0], true, 0); let nb = 0; for (let t = pas; t <= 3 * HEURE; t += pas) nb += avancer(t).nb; return JSON.stringify([nb, S.or, S.victoires, S.heros.map((h) => [h.niv, h.xp]), S.exp, S.metal]); };
    verifier("une absence donne la même chose que le jeu ouvert", essai(3 * HEURE) === essai(10 * SEC)); }
  { S = nouvellePartie(48 * HEURE); S.am.bureau = 1; garnirBureau(S.t); partir(0, 0, [0], false, S.t); const duree0 = S.exp[0].fin - S.t; avancer(24 * HEURE);
    verifier("une horloge reculée ne bloque ni les expéditions ni les arrivages", S.exp[0].fin - S.t === duree0 && S.boutique.fin - S.t === ARRIVAGE && S.recrues.fin - S.t === CANDIDATS_DUREE); }
  { S = nouvellePartie(0); hasard = () => 0.5; S.metal.fer = 1000; ['heaume', 'armure', 'bottes'].forEach((s) => lancerForge(0, s)); const total = S.file.reduce((a, f) => a + f.besoin, 0); avancer(total - 1); const avant = Object.keys(S.objets).length; avancer(total);
    verifier('la file de forge avance pièce par pièce', avant === 2 && Object.keys(S.objets).length === 3 && !S.file.length); }
  { S = nouvellePartie(0); garnirBoutique(0); const a = S.boutique; avancer(ARRIVAGE - 1); const b = S.boutique; avancer(ARRIVAGE); verifier("la boutique se renouvelle à l'heure dite", a === b && S.boutique !== a && S.boutique.fin === 2 * ARRIVAGE); }
  { S = nouvellePartie(0); S.or = 5; verifier("sans assez d'or, on n'achète rien", !acheter('fer', 1) && !acheterArme('arc', 0) && S.or === 5 && S.metal.fer === 26); const n = S.metal.fer, g = vendre('fer', 10); verifier('vendre retire du stock et paie', S.metal.fer === n - 10 && S.or === 5 + g && g === 10 * prixVente('fer') && vendre('fer', 1e9) === 16 * prixVente('fer') && S.metal.fer === 0); }
  { S = nouvellePartie(0); S.heros.push(nouveauHeros(HEROS[2]), nouveauHeros(HEROS[3])); S.equipe = [0, 2, 3]; renvoyer(2); verifier("le renvoi garde les bons aventuriers dans l'équipe", S.equipe.join() === '0,2' && S.heros[2].def.n === HEROS[3].n); }
  { S = nouvellePartie(0); const p = (n) => Object.fromEntries(['heaume', 'armure', 'bottes'].slice(0, n).map((s) => [s, { set: 2, slot: s, plus: 0, jets: {} }])); verifier('le bonus de panoplie compte à partir de la deuxième pièce', !bonusSet(p(1)).b.terre && bonusSet(p(2)).b.terre === 7.5 * BONUS_SET && bonusSet(p(3)).b.terre === 15 * BONUS_SET); }
  { S = nouvellePartie(0); hasard = () => 0; partir(0, 0, [0, 1], false, 0); S.exp[0].chance = 1; avancer(MIN); verifier('vaincre un donjon ouvre sa menace', S.menace[0] === 1 && S.menace[1] === 0); }
  { S = nouvellePartie(0); S.heros[1].def = { ...S.heros[1].def, talent: 'studieux' }; gagnerXp(0, 5); gagnerXp(1, 5); verifier("le talent studieux donne plus d'expérience", S.heros[0].xp === 5 && S.heros[1].xp === 6); }
  { S = nouvellePartie(0); S.or = 1234; S.metal.fer = 99; lancerForge(0, 'heaume'); const texte = JSON.stringify(S), l = lirePartie(texte); verifier('une partie saine se relit à l\\'identique', l.repare === 0 && JSON.stringify(l.s) === texte);
    const refuse = (x) => { try { lirePartie(x); return false; } catch (e) { return true; } }; verifier('une partie illisible, trop récente ou sans aventuriers est refusée', refuse(texte.slice(0, 200)) && refuse(texte.replace('"v":4', '"v":99')) && refuse('null') && refuse(JSON.stringify({ v: 4 })) && refuse(JSON.stringify({ v: 3, heros: [{}] })));
    const s = JSON.parse(texte); delete s.boutique; delete s.recrues; delete s.file; s.heros[0].gear.arme = 77; s.exp = [{ d: 99 }]; s.equipe = [0, 9]; const r = lirePartie(JSON.stringify(s)); S = r.s;
    verifier('une partie incomplète est réparée et se joue', r.repare > 4 && S.or === 1234 && !S.heros[0].gear.arme && !S.exp.length && S.equipe.join() === '0' && !!avancer(S.t + HEURE) && statsHeros(0).vie > 0); }
  { const v = { v: 3, t: 0, or: 7, ouvert: 8, sel: 7, am: {}, metal: { fer: 1 }, mats: [], plans: {}, victoires: { 7: 1 }, menace: [], codex: [], objets: {}, file: [], exp: [{ d: 7, equipe: [0], debut: 0, fin: 9 }], rachat: { prix: 1, o: { set: 2, slot: 'heaume' } }, heros: [0, 1, 2, 3].map(() => ({ gear: {}, alloc: {}, niv: 1, xp: 0, pts: 0 })) }; migrer(v);
    verifier('version 3 : dernier donjon, expédition, rachat, noms et lits suivent', v.ouvert === 15 && v.sel === 13 && v.exp[0].d === 13 && v.rachat.objets[0].set === 3 && v.rachat.gain.or === 1 && v.heros[3].def.n === 'Sacha' && v.am.bureau === 1 && v.am.dortoir === 1); }
  verifier('chaque matériau a son singulier', MATS_UN.length === MATS.length && nomRes(M.gemme, 1) === 'gemme brute' && nomRes(M.gemme, 2) === 'gemmes brutes');

  /* Version 4.2 : ventes, fontes, comparaisons, parties collées */
  { S = nouvellePartie(0); hasard = Math.random; const ajout = (q, plus = 0, set = 2) => { const o = { set, slot: 'heaume', plus, q, jets: tirerJets(set, 'heaume', q) }; o.id = S.nid++; S.objets[o.id] = o; return o; };
    const l = [ajout(0), ajout(1), ajout(1), ajout(3), ajout(0, 2)], etat = () => JSON.stringify([S.or, S.essence, S.metal, S.mats, S.objets]), avant = etat(); l[2].verrou = 1; const avant2 = etat();
    verifier('un lot laisse les pièces verrouillées, renforcées ou trop belles', piecesLot(1).map((o) => o.id).join() === [l[0].id, l[1].id].join() && piecesLot(3, 'bottes').length === 0);
    verifier('une pièce verrouillée ne se vend ni ne se fond', !vendreObjet(l[2].id) && !ceder([l[2].id], true) && etat() === avant2 && avant !== avant2);
    const rend = (geste) => { geste(); const change = etat() !== avant2, ok = racheter(); return change && ok && etat() === avant2 && !racheter(); };
    verifier('une vente groupée, une fonte et une vente de matériaux s\\'annulent sans rien gagner', rend(() => ceder(piecesLot(3).map((o) => o.id), false)) && rend(() => ceder([l[3].id, l[4].id, l[4].id], true)) && rend(() => vendre('fer', 10)));
    ceder([l[3].id], true); const o0 = S.objets[l[3].id]; S.essence -= 1; const bloque = !racheter() && !S.objets[l[3].id]; S.essence += 1; verifier("on n'annule pas une fonte dont l'essence est dépensée", !o0 && bloque && racheter());
    vendreObjet(l[0].id); const texte = JSON.stringify(S), lu = lirePartie(texte); verifier("l'annulation survit à l'enregistrement", lu.repare === 0 && JSON.stringify(lu.s) === texte);
    const vieux = JSON.parse(texte); vieux.rachat = { o: vieux.rachat.objets[0], prix: 3 }; const lv = lirePartie(JSON.stringify(vieux)); S = lv.s; const or = S.or; verifier("l'annulation d'une vente de la version 4.1 marche encore", lv.repare === 0 && racheter() && S.or === or - 3 && !!S.objets[l[0].id]);
    const faux = JSON.parse(texte); faux.rachat.gain = {}; verifier('une annulation gratuite est refusée', lirePartie(JSON.stringify(faux)).s.rachat === null);
    const code = JSON.parse(texte); code.heros[0].def.n = '<img src=x>'; code.am.foyer = '<b>'; code.heros[0].alloc = { feu: '<b>' }; code.exp = [{ d: 0, m: '<b>', equipe: [0], debut: 0, fin: 1, chance: 1, butin: 0 }]; const lc = lirePartie(JSON.stringify(code)).s; verifier('une partie collée ne peut pas glisser de code dans la page', !JSON.stringify([lc.heros, lc.am, lc.exp]).includes('<'));
    S = lirePartie(texte).s; const c = comparer(0, 'heaume', l[3], 0); verifier('comparer ne change rien et dit les écarts', !S.heros[0].gear.heaume && c.ecarts.some((e) => e.st === 'terre' && e.v > 0) && c.f1.brute > c.f0.brute && !c.panoplies.length); }
  { S = nouvellePartie(0); const f = force([0, 1], 5), g = diagnostic(f, 5), pire = Math.min(...f.seuils.map((x) => x.a / x.v)); verifier('le diagnostic donne la statistique la plus en retard', g.quoi === 'seuil' && g.a / g.v === pire && g.manque === g.v - g.a && ['degats', 'encaisse'].includes(diagnostic(force([0, 1], 1), 1).quoi)); }
  { S = nouvellePartie(0); verifier('les matériaux rares sont reconnus', matRare(M.gemme) && matRare(M.coeur) && !matRare(M.cuir) && !matRare('mat3') && !matRare('fer') && JSON.stringify(manqueCout({ or: 100, fer: 20 })) === '{"or":40}'); }
})()`);
