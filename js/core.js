/* Règles du jeu, sans affichage. S est l'état de la partie. */
let S;
let hasard = Math.random;

/* Description d'un aventurier : nom, classe, élément, apparence, talent. */
const def = (h) => { const d = S.heros[h].def, c = CLASSES[d.classe]; return { habit: HABITS[d.classe], talent: 'aucun', ...d, arme: c.arme, job: c.n[d.f ? 1 : 0], coiffe: c.coiffe }; };
const nouveauHeros = (d) => ({ def: d, niv: 1, xp: 0, pts: 0, alloc: {}, gear: {} });
/* Une ligne de l'histoire, vide si elle n'est pas écrite. quoi : 'decouverte' ou 'victoire'. */
const recit = (d, quoi) => (RECITS[d] || {})[quoi] || '';
const nouvellePartie = (t = Date.now()) => ({
  v: 6, t, or: 60, metal: { fer: 26, acier: 0, mithril: 0, adamant: 0, orichalque: 0 }, mats: MATS.map(() => 0), essence: 0,
  am: {}, heros: [nouveauHeros(HEROS[0]), nouveauHeros(HEROS[1])], objets: {}, nid: 1, file: [], exp: [],
  plans: { '0-arme': 1, '0-heaume': 1, '0-armure': 1, '0-bottes': 1, '0-anneau': 1 }, plansPlus: {},
  ouvert: 1, menace: DONJONS.map(() => 0), victoires: {}, sel: 0, selM: 0, equipe: [0, 1], but: 'force', journal: recit(0, 'decouverte') ? [recit(0, 'decouverte')] : [], intro: 0,
  boutique: boutiqueVide(t), recrues: { fin: 0, niveau: 0, liste: [] }, rachat: null, codex: DONJONS.map(() => 0),
  commandes: { fin: 0, liste: [] }, poincons: DONJONS.map(() => 0), bilan: { debut: t, chefs: 0, livrees: 0, fin: 0, vu: 0 },
});
const am = (k) => S.am[k] || 0;
const noter = (t) => { S.journal.unshift(t); S.journal.length = Math.min(S.journal.length, 8); };
const stock = (k) => (k === 'or' ? S.or : k === 'essence' ? S.essence : k.startsWith('mat') ? S.mats[+k.slice(3)] : S.metal[k]);
const ajouter = (k, v) => { if (k === 'or') S.or += v; else if (k === 'essence') S.essence += v; else if (k.startsWith('mat')) S.mats[+k.slice(3)] += v; else S.metal[k] += v; };
const peutPayer = (c) => Object.entries(c).every(([k, v]) => stock(k) >= v);
const payer = (c) => Object.entries(c).forEach(([k, v]) => ajouter(k, -v));
/* Ce qu'il manque pour payer un coût : vide si on peut payer. */
const manqueCout = (c) => Object.fromEntries(Object.entries(c).filter(([k, v]) => stock(k) < v).map(([k, v]) => [k, v - stock(k)]));
const auHasard = (l) => l[Math.min(l.length - 1, Math.floor(hasard() * l.length))];
const maj = (t) => t[0].toUpperCase() + t.slice(1);
const nomRes = (k, n = 2) => (k.startsWith('mat') ? (n < 2 ? MATS_UN : MATS)[+k.slice(3)] : k);

/* ---------- Objets ---------- */
/* Poids d'une famille de statistiques : emplacement + type d'arme + façon. */
const poids = (o, f) => Math.max(0, SLOTS[o.slot].p[f] + ((o.slot === 'arme' && o.type && ARMES_TYPES[o.type].p[f]) || 0) + ((o.facon && FACONS[o.facon].p[f]) || 0));
/* Valeur maximale d'une ligne de statistique, avant renforcement. */
const budget = (o, st) => SETS[o.set].s[st] * poids(o, famille(st));
/* Les lignes d'une pièce ne dépendent ni de son type ni de sa façon. */
const lignes = (set, slot) => Object.keys(SETS[set].s).filter((st) => budget({ set, slot }, st) >= 1);
const nbPoincons = () => S.poincons.reduce((a, b) => a + b, 0);
const valeurLigne = (o, st, jet = o.jets[st]) => Math.max(1, Math.round(budget(o, st) * (0.6 + 0.4 * jet) * (o.eveil ? EVEIL : 1) * (1 + PLUS_EFFET * o.plus) * (1 + POINCON_LIGNES * nbPoincons())));
/* Façons proposées pour une pièce, l'équilibrée d'abord : il faut une ligne à renforcer, et une autre qui couvre la perte. */
const faconsOuvertes = () => S.ouvert >= FACONS_DES;
const faconsPossibles = (set, slot, type) => {
  const fam = lignes(set, slot).map(famille), a = (p, ok) => Object.entries(p).some(([f, v]) => fam.includes(f) && ok(f, v));
  return Object.keys(FACONS).filter((k) => k === 'equilibree' || (a(FACONS[k].p, (f, v) => v > 0) && a(FACONS[k].p, (f, v) => v < 0 && poids({ slot, type }, f) >= -v)));
};
const statsObjet = (o) => Object.fromEntries(Object.keys(o.jets).map((st) => [st, valeurLigne(o, st)]));
const jetMoyen = (o) => { const v = Object.values(o.jets); return v.reduce((a, b) => a + b, 0) / v.length; };
const nomPiece = (slot, type) => (slot === 'arme' && type ? ARMES_TYPES[type].n : SLOTS[slot].n);
const nomObjet = (o) => `${nomPiece(o.slot, o.type)} ${SETS[o.set].n}${o.plus ? ' +' + o.plus : ''}`;
const plusMax = () => PLUS_BASE + Object.keys(S.plansPlus).length;
const coutForge = (set, slot) => {
  const s = SETS[set], c = { [s.metal]: SLOTS[slot].metal }; if (s.mat !== null) c['mat' + s.mat] = SLOTS[slot].mat;
  if (s.petite) { c['mat' + s.communs[0]] = 4 + Math.floor(s.rang / 2); c['mat' + s.communs[1]] = 2 + Math.floor(s.rang / 3); if (s.rang > 3) c[M.gemme] = Math.ceil((s.rang - 3) / 4); }
  return c;
};
const coutPlus = (o) => {
  const m = SETS[o.set].metal, n = o.plus + 1;
  return { or: Math.round(METAUX[m].or * 2 * n ** 1.6), [m]: Math.ceil(SLOTS[o.slot].metal * 0.35 * n), ...(SETS[o.set].mat === null ? {} : { ['mat' + SETS[o.set].mat]: Math.ceil(SLOTS[o.slot].mat * 0.25 * n) }),
    ...(n > 4 ? { [M.poudre]: Math.ceil((n - 4) / 2) } : {}), ...(n > 9 ? { [M.cristal]: Math.ceil((n - 9) / 3) } : {}) };
};
const coutRetrempe = (o) => ({ essence: Math.ceil((2 + SETS[o.set].rang) * 1.35 ** (o.retrempes || 0)) });
const tempsForge = (set, slot, lent) => (lent ? LENT_DUREE : 1) * METAUX[SETS[set].metal].t * (SLOTS[slot].metal / 5) * 0.88 ** am('enclume');
const forgeable = (set, slot) => SETS[set].slots.includes(slot) && !!S.plans[set + '-' + slot] && MK.indexOf(SETS[set].metal) <= am('foyer');
const gainFonte = (o) => ({ essence: 1 + SETS[o.set].rang + o.plus, [SETS[o.set].metal]: Math.floor(SLOTS[o.slot].metal * (0.4 + 0.15 * o.plus * (o.plus + 1) / 2)) });

const peutPorter = (h, o) => o.slot !== 'arme' || def(h).arme === o.type;

/* ---------- Qualité ---------- */
const maitrise = (set, lent) => (lent ? LENT_MAITRISE : 0) + POINCON_MAITRISE * nbPoincons() + MAITRISE.outils * am('outils') + MAITRISE.enclume * am('enclume') + MAITRISE.foyer * Math.max(0, am('foyer') - MK.indexOf(SETS[set].metal));
function chancesQualite(m) { const p = QUALITES.map((q, i) => q.poids * (1 + m / 100) ** i), t = p.reduce((a, b) => a + b, 0); return p.map((x) => x / t); }
function tirerQualite(m) { let r = hasard(); const c = chancesQualite(m); for (let i = 0; i < c.length; i++) { r -= c[i]; if (r < 0) return i; } return c.length - 1; }
const tirerJet = (q) => { const [a, b] = QUALITES[q].jets; return a + (b - a) * hasard(); };
const tirerJets = (set, slot, q) => Object.fromEntries(lignes(set, slot).map((st) => [st, tirerJet(q)]));
const qualiteDepuis = (jets) => { const v = Object.values(jets), m = v.reduce((a, b) => a + b, 0) / v.length; return m >= 0.93 ? 4 : m >= 0.76 ? 3 : m >= 0.52 ? 2 : m >= 0.27 ? 1 : 0; };
function retremper(o, st) { const c = coutRetrempe(o); if (!peutPayer(c)) return false; payer(c); o.retrempes = (o.retrempes || 0) + 1; o.jets[st] = tirerJet(o.q); return true; }

/* Sublimer : des éclats d'étoile font monter la qualité d'un cran. Éveiller : des cœurs anciens renforcent toute la pièce, une seule fois. */
const coutSublime = (o) => (o.q < SUBLIME.length ? { [M.etoile]: SUBLIME[o.q] * (1 + Math.floor(SETS[o.set].rang / 6)) } : null);
const coutEveil = (o) => ({ [M.coeur]: Math.max(1, SETS[o.set].rang - 12) });
function sublimer(o) { const c = coutSublime(o); if (!c || !peutPayer(c)) return false; payer(c); o.q++; Object.keys(o.jets).forEach((st) => { o.jets[st] = tirerJet(o.q); }); return true; }
function eveiller(o) { const c = coutEveil(o); if (o.eveil || !peutPayer(c)) return false; payer(c); o.eveil = 1; return true; }

const fileMax = () => FILE_BASE + FILE_ETABLI * am('etabli'), lenteOuverte = () => am('etabli') > 0;
/* facon : clé de FACONS. lent : plus long, mais une maîtrise plus haute pour cette pièce. */
function lancerForge(set, slot, type, { facon = 'equilibree', lent = false } = {}) {
  const c = coutForge(set, slot);
  if (slot === 'arme' && !(ARMES_TYPES[type] && ARMES_TYPES[type].forge)) return false;
  if (!forgeable(set, slot) || S.file.length >= fileMax() || !peutPayer(c) || (lent && !lenteOuverte())) return false;
  if (facon !== 'equilibree' && !(faconsOuvertes() && faconsPossibles(set, slot, type).includes(facon))) return false;
  payer(c); S.file.push({ set, slot, ...(slot === 'arme' ? { type } : {}), ...(facon === 'equilibree' ? {} : { facon }), ...(lent ? { lent: 1 } : {}), besoin: tempsForge(set, slot, lent), fait: 0 });
  return true;
}
/* Retire une pièce de la file, même commencée. Renvoie ce qui est rendu : tous les matériaux, mais pas le temps passé. */
function retirerFile(i) { const f = S.file[i]; if (!f) return null; const c = coutForge(f.set, f.slot); S.file.splice(i, 1); Object.entries(c).forEach(([k, v]) => ajouter(k, v)); return c; }
/* Ajoute une pièce au stock, et l'équipe si un aventurier de la bonne classe n'a rien à cet emplacement. */
function ranger(o) {
  o.id = S.nid++; S.objets[o.id] = o;
  const h = S.heros.findIndex((x, i) => !x.gear[o.slot] && peutPorter(i, o));
  if (h >= 0) S.heros[h].gear[o.slot] = o.id;
  return h;
}
function finirForge(f, R) {
  const q = tirerQualite(maitrise(f.set, f.lent)), jets = tirerJets(f.set, f.slot, q);
  const o = { set: f.set, slot: f.slot, ...(f.type ? { type: f.type } : {}), ...(f.facon ? { facon: f.facon } : {}), plus: 0, q, jets }, h = ranger(o);
  const t = `${nomObjet(o)}, qualité ${QUALITES[q].n}${h >= 0 ? `, ${def(h).n} s'en équipe` : ', au stock'}.`; noter(t); R.dit.push(t); if (q === QUALITES.length - 1) S.bilan.chefs++;
  /* Au tout début, on montre ce que la pièce change. */
  if (h >= 0 && S.ouvert === 1) { const g = tenue(h); delete g[o.slot]; const x = [{ [h]: statsHeros(h, g) }, {}].map((r) => Math.round(estimer(equipeDe(h), 0, 0, r).chance * 100)); if (x[0] !== x[1]) noter(`Réussite à la cave : ${x[0]} % → ${x[1]} %.`); }
  R.faits.push(`${nomObjet(o)} (${QUALITES[q].n})`); R.change = true;
  return o;
}
const porteur = (id) => S.heros.findIndex((h) => Object.values(h.gear).includes(id));
/* L'expédition partie avec cette pièce, s'il y en a une : même retirée, la pièce ne revient qu'avec l'équipe. */
const voyageDe = (id) => S.exp.find((e) => e.pieces.includes(id));
/* Une pièce disponible n'est ni portée ni en route. Un membre de l'équipe partie avec elle (h) peut quand même la reprendre. */
const disponible = (o, h) => { if (porteur(o.id) >= 0) return false; const e = voyageDe(o.id); return !e || e.equipe.includes(h); };
const libres = (slot, h) => Object.values(S.objets).filter((o) => (!slot || o.slot === slot) && disponible(o, h));
function equiper(h, id) { const o = S.objets[id]; if (!o || !disponible(o, h) || !peutPorter(h, o)) return false; S.heros[h].gear[o.slot] = o.id; return true; }

/* ---------- Boutique et revente ---------- */
const enVente = (k) => !JAMAIS_VENDUS.includes(k) && (k === 'fer' || DONJONS.some((d, i) => i < S.ouvert && (d.metal[k] || k === 'mat' + i || (+k.slice(3) >= DONJONS.length && EXTRAS[i][k]))));
const prixVente = (k) => Math.max(1, Math.floor(PRIX[k] * REVENTE));
const prixObjet = (o) => Math.max(1, Math.round(VALEUR_ARME[SETS[o.set].rang] * REVENTE_OBJET * (0.5 + jetMoyen(o)) * (1 + 0.25 * o.plus)));
function acheter(k, n) { const c = PRIX[k] * n; if (!(n > 0) || !enVente(k) || S.or < c) return false; S.or -= c; ajouter(k, n); return true; }
function vendre(k, n) { n = Math.min(n, stock(k)); if (!(n > 0)) return 0; const or = n * prixVente(k); ajouter(k, -n); S.or += or; S.rachat = { fonte: 0, objets: [], mats: { [k]: n }, gain: { or } }; return or; }
/* Vendre ou fondre des pièces libres. S.rachat garde la dernière opération : l'annuler rend exactement ce qu'elle a rapporté. */
const cessible = (o) => !!o && !o.verrou && disponible(o);
const precieuse = (o) => o.q >= 3 || o.plus > 0 || !!o.eveil;
const matRare = (k) => k.startsWith('mat') && +k.slice(3) >= DONJONS.length && !EXTRAS.some((e) => e[k] >= RARE);
const gainCession = (l, fonte) => l.reduce((a, o) => { Object.entries(fonte ? gainFonte(o) : { or: prixObjet(o) }).forEach(([k, v]) => { if (v) a[k] = (a[k] || 0) + v; }); return a; }, {});
/* Pièces d'un lot : libres, jusqu'à une qualité. Le travail déjà investi (renforcement, éveil) n'y passe jamais. */
const piecesLot = (q, slot) => libres(slot).filter((o) => cessible(o) && o.q <= q && !o.plus && !o.eveil);
function ceder(ids, fonte) {
  const l = [...new Set(ids)].map((id) => S.objets[id]).filter(cessible); if (!l.length) return null;
  const gain = gainCession(l, fonte); l.forEach((o) => { delete S.objets[o.id]; }); Object.entries(gain).forEach(([k, v]) => ajouter(k, v));
  return (S.rachat = { fonte: fonte ? 1 : 0, objets: l, mats: {}, gain });
}
const vendreObjet = (id) => !!ceder([id], false);
function racheter() {
  const r = S.rachat; if (!r || !peutPayer(r.gain)) return false;
  payer(r.gain); r.objets.forEach((o) => { if (S.objets[o.id]) o.id = S.nid++; S.objets[o.id] = o; }); Object.entries(r.mats).forEach(([k, v]) => ajouter(k, v)); S.rachat = null; return true;
}
/* Le marchand propose les armes que la forge ne fait pas, une par panoplie dont le donjon a été vaincu. Ses jets sont visibles avant l'achat. */
const TYPES_VENDUS = Object.keys(ARMES_TYPES).filter((k) => !ARMES_TYPES[k].forge);
const armeDebloquee = (set) => set === 0 || !!S.victoires[set - 1];
const boutiqueVide = (t) => ({ fin: t + ARRIVAGE, armes: Object.fromEntries(TYPES_VENDUS.map((k) => [k, {}])) });
function garnirBoutique(t) {
  if (t >= S.boutique.fin) S.boutique = boutiqueVide(t);
  TYPES_VENDUS.forEach((type) => SETS.slice(0, GRANDES).forEach((_, set) => { if (armeDebloquee(set) && S.boutique.armes[type][set] === undefined) { const q = tirerQualite(MAITRISE_MARCHAND), jets = tirerJets(set, 'arme', q), l = faconsOuvertes() ? faconsPossibles(set, 'arme', type).slice(1) : []; S.boutique.armes[type][set] = { q, jets, ...(l.length && hasard() < FACON_MARCHAND ? { facon: auHasard(l) } : {}) }; } }));
}
function acheterArme(type, set) {
  const a = S.boutique.armes[type][set]; if (!a || S.or < PRIX_ARME[set]) return null;
  S.or -= PRIX_ARME[set]; S.boutique.armes[type][set] = null; const o = { set, slot: 'arme', type, plus: 0, ...a }, h = ranger(o);
  noter(`${nomObjet(o)} : acheté à la boutique${h >= 0 ? `, ${def(h).n} s'en équipe` : ', au stock'}.`); return o;
}

/* ---------- Commandes de la guilde ---------- */
const prixIngredients = (set, slot) => Object.entries(coutForge(set, slot)).reduce((a, [k, v]) => a + PRIX[k] * v, 0);
const commandesOuvertes = () => S.ouvert >= COMMANDES.des;
/* Pièces que la guilde peut demander : ce que la forge sait faire en une heure, parmi les meilleurs rangs. */
function piecesDemandees() {
  const l = SETS.flatMap((s, set) => s.slots.filter((slot) => forgeable(set, slot) && tempsForge(set, slot) <= COMMANDES.forgeMax).map((slot) => ({ set, slot }))), haut = Math.max(...l.map((x) => SETS[x.set].rang));
  return l.filter((x) => SETS[x.set].rang >= haut - COMMANDES.ecart);
}
/* Les récompenses possibles d'une pièce. Revendues, elles valent toujours moins que ses ingrédients. */
function recompenses(set, slot) {
  const { rang, metal, don } = SETS[set], D = DONJONS[Math.max(0, don)], poudre = Math.floor(rang / 5);
  return [{ or: Math.max(1, Math.floor(Math.min(COMMANDES.partPrix * prixIngredients(set, slot), D.or * COMMANDES.tempsOr / D.dur))) }, { essence: COMMANDES.essence * (1 + rang) },
    { [metal]: Math.ceil(COMMANDES.metal * SLOTS[slot].metal) }, { [M.gemme]: 1 + Math.floor(rang / 3), ...(poudre ? { [M.poudre]: poudre } : {}) }];
}
/* La plus haute qualité, de correcte à superbe, que la forge atteint assez souvent. */
function qualiteDemandee(set) { const c = chancesQualite(maitrise(set)); for (let q = 3; q > 1; q--) if (c.slice(q).reduce((a, b) => a + b, 0) >= COMMANDES.chance) return q; return 1; }
function tirerCommande() {
  const l = piecesDemandees().filter((x) => !S.commandes.liste.some((c) => c.set === x.set && c.slot === x.slot)); if (!l.length) return null;
  const { set, slot } = auHasard(l), type = slot === 'arme' ? auHasard(Object.keys(ARMES_TYPES).filter((k) => ARMES_TYPES[k].forge)) : undefined, facons = faconsOuvertes() ? faconsPossibles(set, slot, type).slice(1) : [];
  /* Une pièce se renforce sur son porteur : pas de renforcement demandé sur une arme que personne ne porte. */
  const but = auHasard(['qualite', ...(type && !S.heros.some((_, h) => def(h).arme === type) ? [] : ['plus']), ...(facons.length ? ['facon'] : [])]), val = but === 'qualite' ? qualiteDemandee(set) : but === 'facon' ? auHasard(facons) : 1 + Math.floor(hasard() * Math.min(COMMANDES.plus, plusMax()));
  return { set, slot, ...(type ? { type } : {}), but, val, gain: auHasard(recompenses(set, slot)) };
}
/* Renouvelle les commandes à l'heure dite. Celle que le joueur garde reste, à la première place. */
function garnirCommandes(t) {
  if (!commandesOuvertes() || t < S.commandes.fin) return false;
  S.commandes = { fin: t + COMMANDES.duree, liste: S.commandes.liste.filter((c) => c.garde) };
  while (S.commandes.liste.length < COMMANDES.nb) { const c = tirerCommande(); if (!c) break; S.commandes.liste.push(c); }
  return true;
}
/* Garde une commande au prochain renouvellement, une seule à la fois ; la même action la relâche. */
function garderCommande(i) { const c = S.commandes.liste[i]; if (!c) return false; const garde = !c.garde; S.commandes.liste.forEach((x) => { delete x.garde; }); if (garde) c.garde = 1; return garde; }
const convient = (o, c) => o.set === c.set && o.slot === c.slot && o.type === c.type && (c.but === 'qualite' ? o.q >= c.val : c.but === 'facon' ? o.facon === c.val : o.plus >= c.val);
/* Pièces du stock qui remplissent une commande, la moins chère d'abord. */
const piecesCommande = (c) => Object.values(S.objets).filter((o) => cessible(o) && convient(o, c)).sort((a, b) => prixObjet(a) - prixObjet(b) || a.id - b.id);
/* Livre une pièce, qui est détruite. Renvoie la récompense, ou null si rien n'est livré. */
function livrer(i, id) {
  const c = S.commandes.liste[i], o = S.objets[id]; if (!c || !cessible(o) || !convient(o, c)) return null;
  delete S.objets[id]; S.commandes.liste.splice(i, 1); Object.entries(c.gain).forEach(([k, v]) => ajouter(k, v)); S.bilan.livrees++;
  noter(`Commande livrée : ${nomObjet(o)}.`); return c.gain;
}

/* ---------- Recrutement ---------- */
const lits = () => 3 + am('dortoir');
const niveauRecrue = () => Math.max(1, Math.floor(0.7 * S.heros.reduce((a, h) => a + h.niv, 0) / S.heros.length));
function tirerCandidat() {
  const au = auHasard, B = BUREAU[am('bureau')];
  const f = hasard() < 0.5 ? 1 : 0, pris = [...S.heros.map((h) => h.def.n), ...S.recrues.liste.map((c) => c.def.n)], noms = PRENOMS[f ? 'f' : 'm'].filter((n) => !pris.includes(n));
  let r = hasard() * 100, rang = 0; while (rang < 3 && (r -= B.talents[rang]) >= 0) rang++;
  /* Une classe pas encore présente dans la guilde a plus de chances de venir. */
  const deja = [...S.heros.map((h) => h.def.classe), ...S.recrues.liste.map((c) => c.def.classe)], neuves = Object.keys(CLASSES).filter((c) => !deja.includes(c));
  const classe = au(neuves.length && hasard() < 0.7 ? neuves : Object.keys(CLASSES));
  return { niv: niveauRecrue(), def: { n: au(noms.length ? noms : PRENOMS.f), f, classe, el: au(Object.keys(ELEMENTS)), cheveux: au(CHEVEUX), longs: f, barbe: !f && hasard() < 0.45 ? 1 : 0, talent: au(Object.keys(TALENTS).filter((k) => TALENTS[k].rang === rang)) } };
}
function garnirBureau(t) {
  if (!am('bureau') || (t < S.recrues.fin && S.recrues.niveau === am('bureau'))) return false;
  S.recrues = { fin: t + CANDIDATS_DUREE, niveau: am('bureau'), liste: [] };
  for (let i = 0; i < BUREAU[am('bureau')].nb; i++) S.recrues.liste.push(tirerCandidat());
  return true;
}
const prixCandidat = (c) => prixRecrue(c.niv, TALENTS[c.def.talent].rang);
function recruter(i) {
  const c = S.recrues.liste[i]; if (!c || S.heros.length >= lits() || S.or < prixCandidat(c)) return false;
  S.or -= prixCandidat(c); S.recrues.liste.splice(i, 1); S.heros.push({ ...nouveauHeros(c.def), niv: c.niv, pts: (c.niv - 1) * PTS_NIVEAU }); noter(`${c.def.n} rejoint la guilde.`); return true;
}
/* Les expéditions désignent les héros par leur place : on ne renvoie personne tant qu'une équipe est dehors. */
const peutRenvoyer = () => S.heros.length > HEROS_MIN && !S.exp.length;
function renvoyer(h) { if (!peutRenvoyer()) return false; noter(`${def(h).n} quitte la guilde. Son équipement retourne au stock.`); S.heros.splice(h, 1); S.equipe = S.equipe.filter((x) => x !== h).map((x) => (x > h ? x - 1 : x)); return true; }

/* Parties commencées avant les classes : chaque arme portée devient celle de la classe de son porteur. */
function migrer(s) {
  if (s.v === 2) {
    /* Le givre est devenu l'eau, et la foudre l'agilité. */
    const noms = { givre: 'eau', foudre: 'agilite', rGivre: 'rEau', rFoudre: 'rAgilite' };
    const renommer = (x) => Object.fromEntries(Object.entries(x || {}).map(([k, v]) => [noms[k] || k, v]));
    Object.values(s.objets).forEach((o) => { o.jets = renommer(o.jets); o.q = qualiteDepuis(o.jets); }); s.heros.forEach((h) => { h.alloc = renommer(h.alloc); });
    Object.values(s.objets).forEach((o) => { if (o.slot === 'arme' && !o.type) { const h = s.heros.findIndex((x) => x.gear.arme === o.id); o.type = h >= 0 ? CLASSES[HEROS[h].classe].arme : 'epee'; } });
    s.file.forEach((f) => { if (f.slot === 'arme' && !f.type) f.type = 'epee'; });
    s.rachat = null; s.codex = ANCIENS_DONJONS.map((d, i) => ((s.victoires || {})[i] || 0) * DONJONS[d].tues); s.v = 3;
  }
  if (s.v === 3) {
    /* Huit donjons ont été ajoutés entre les anciens : on déplace tout ce qui dépend de leur numéro. */
    const dj = (d) => ANCIENS_DONJONS[d], pan = (set) => (set === 0 ? 0 : dj(set - 1) + 1);
    const liste = (l) => DONJONS.map((_, d) => (l || [])[ANCIENS_DONJONS.indexOf(d)] || 0), cles = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [dj(k), v]));
    [...Object.values(s.objets), ...s.file, ...(s.rachat ? [s.rachat.o] : [])].forEach((o) => { o.set = pan(o.set); });
    s.plans = Object.fromEntries(Object.keys(s.plans).map((k) => { const [set, slot] = k.split('-'); return [pan(+set) + '-' + slot, 1]; }));
    s.plansPlus = cles(s.plansPlus); s.victoires = cles(s.victoires); s.mats = [...liste(s.mats), ...Array(MATS.length - DONJONS.length).fill(0)]; s.menace = liste(s.menace); s.codex = liste(s.codex);
    const fini = s.ouvert === 8 && s.victoires[13]; s.ouvert = fini ? 15 : dj(s.ouvert - 1) + 1; s.sel = dj(s.sel); s.exp.forEach((e) => { e.d = dj(e.d); });
    s.metal.orichalque = 0; s.heros.forEach((h, i) => { h.def = HEROS[i]; });
    if (s.heros.length > 2) s.am.bureau = 1;
    s.am.dortoir = Math.max(0, s.heros.length - 3); s.boutique = boutiqueVide(s.t); s.recrues = { fin: 0, niveau: 0, liste: [] }; s.v = 4;
  }
  if (s.v === 4) {
    /* Une expédition déjà partie emporte ce que son équipe porte. Le début de la partie est inconnu : 0. */
    (s.exp || []).filter((e) => e && Array.isArray(e.equipe)).forEach((e) => { e.pieces = e.equipe.flatMap((h) => Object.values((s.heros[h] || {}).gear || {})); e.vue = e.chance; });
    s.commandes = { fin: 0, liste: [] }; s.poincons = DONJONS.map(() => 0); s.but = 'force';
    s.bilan = { debut: 0, chefs: Object.values(s.objets || {}).filter((o) => o && o.q === QUALITES.length - 1).length, livrees: 0, fin: (s.victoires || {})[DONJONS.length - 1] ? s.t : 0, vu: 0 }; s.v = 5;
  }
  if (s.v === 5) {
    /* Le résultat se tirait au retour, avec e.chance ; il vient maintenant d'un combat. On garde à chaque équipe en route la réussite qu'elle avait. */
    (s.exp || []).filter((e) => e && Array.isArray(e.equipe) && e.equipe.length).forEach((e) => {
      const c = Math.max(0, Math.min(1, +e.chance || 0)), gagne = Math.random() < c, n = e.equipe.length; let r = 0.7; while (r < 2 && reussite(r) < Math.max(0.02, Math.min(0.98, c))) r += 0.01;
      const eq = e.equipe.map(() => [r / n, r / n, r / n]); let graine = 0; while (graine < 5000 && combattre(eq, graine).gagne !== gagne) graine++;
      e.combat = { eq, graine }; e.dur = e.fin - e.debut; e.fin = Math.max(Math.min(s.t, e.fin), finCombat(e)); delete e.chance;
    }); s.v = 6;
  }
  /* Avant la version 4.2, on n'annulait que la vente d'une pièce : { o, prix }. */
  if (s.rachat && s.rachat.o) s.rachat = { fonte: 0, objets: [s.rachat.o], mats: {}, gain: { or: s.rachat.prix } };
  return s;
}

/* Remet d'aplomb une partie à laquelle il manque des morceaux. Renvoie le nombre de réparations. */
function reparer(s) {
  const neuve = nouvellePartie(s.t), objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x), nombre = Number.isFinite, a = (o, k) => Object.hasOwn(o, k); let n = 0;
  const refaire = (o, k, v) => { o[k] = v; n++; }, garder = (k, ok) => { const l = s[k].filter(ok); if (l.length !== s[k].length) refaire(s, k, l); };
  for (const k in neuve) { const x = neuve[k], y = s[k]; if (Array.isArray(x) ? !Array.isArray(y) : objet(x) ? !objet(y) : typeof x === 'number' ? !nombre(y) : y === undefined) refaire(s, k, x); }
  MK.forEach((k) => { if (!nombre(s.metal[k])) refaire(s.metal, k, 0); });
  ['mats', 'menace', 'codex', 'poincons'].forEach((k) => neuve[k].forEach((_, i) => { if (!nombre(s[k][i])) refaire(s[k], i, 0); }));
  if (!nombre(s.boutique.fin) || !TYPES_VENDUS.every((k) => objet((s.boutique.armes || {})[k]))) refaire(s, 'boutique', neuve.boutique);
  if (!nombre(s.recrues.fin) || !Array.isArray(s.recrues.liste)) refaire(s, 'recrues', neuve.recrues);
  const piece = (o) => objet(o) && Number.isInteger(o.set) && !!SETS[o.set] && a(SLOTS, o.slot) && (o.slot !== 'arme' || a(ARMES_TYPES, o.type)), jets = (j) => objet(j) && Object.keys(j).length > 0 && Object.entries(j).every(([st, v]) => a(STATS, st) && nombre(v));
  const entiere = (o) => piece(o) && jets(o.jets) && !!QUALITES[o.q];
  const cout = (c) => objet(c) && Object.entries(c).every(([k, v]) => (['or', 'essence', ...MK].includes(k) || MATS.some((_, i) => k === 'mat' + i)) && nombre(v) && v > 0);
  /* Une façon inconnue disparaît : la pièce redevient équilibrée. Seules les armes ont un type. */
  const facon = (x) => { if (objet(x) && x.slot && x.slot !== 'arme' && x.type !== undefined) { delete x.type; n++; } if (objet(x) && x.facon !== undefined && (!a(FACONS, x.facon) || x.facon === 'equilibree')) { delete x.facon; n++; } };
  /* Une partie peut venir d'un texte collé : ce qui s'affiche tel quel (noms, niveaux) est vérifié aussi. */
  for (const k in s.am) if (!a(AMELIOS, k) || !Number.isInteger(s.am[k]) || s.am[k] < 0 || s.am[k] > AMELIOS[k].max) { delete s.am[k]; n++; }
  for (const k in s.victoires) if (!nombre(s.victoires[k])) { delete s.victoires[k]; n++; }
  const nettoyer = (d) => { const nom = String(d.n).replace(/[<>&"']/g, '').slice(0, 24); if (d.n !== nom) refaire(d, 'n', nom); if (!a(ELEMENTS, d.el)) refaire(d, 'el', 'terre'); if (d.talent !== undefined && !a(TALENTS, d.talent)) refaire(d, 'talent', 'aucun'); };
  s.heros.forEach((h) => nettoyer(h.def));
  for (const id in s.objets) { const o = s.objets[id]; facon(o); if (!entiere(o) || !Number.isInteger(+id)) { delete s.objets[id]; n++; } else { if (o.id !== +id) refaire(o, 'id', +id); if (!nombre(o.plus)) refaire(o, 'plus', 0); if (o.retrempes !== undefined && !nombre(o.retrempes)) refaire(o, 'retrempes', 0); } }
  const suivant = Math.max(0, ...Object.keys(s.objets).map(Number)) + 1; if (s.nid < suivant) refaire(s, 'nid', suivant);
  s.heros.forEach((h) => {
    ['gear', 'alloc'].forEach((k) => { if (!objet(h[k])) refaire(h, k, {}); }); [['niv', 1], ['xp', 0], ['pts', 0]].forEach(([k, v]) => { if (!nombre(h[k])) refaire(h, k, v); });
    for (const st in h.alloc) if (!a(POINT, st) || !nombre(h.alloc[st])) { delete h.alloc[st]; n++; }
    for (const slot in h.gear) if (!a(SLOTS, slot) || !s.objets[h.gear[slot]]) { delete h.gear[slot]; n++; }
  });
  const la = (h) => Number.isInteger(h) && !!s.heros[h];
  s.exp.filter(objet).forEach((e) => ['m', 'vue', 'butin'].forEach((k) => { if (e[k] === undefined) refaire(e, k, 0); }));
  s.exp.filter(objet).forEach((e) => { if (!nombre(e.vue)) refaire(e, 'vue', 0); const l = Array.isArray(e.pieces) ? e.pieces.filter((id) => !!s.objets[id]) : []; if (!Array.isArray(e.pieces) || l.length !== e.pieces.length) refaire(e, 'pieces', l); });
  s.file.forEach((f) => { facon(f); if (objet(f) && f.lent !== undefined && f.lent !== 1) { delete f.lent; n++; } });
  garder('file', (f) => piece(f) && nombre(f.besoin) && nombre(f.fait)); garder('equipe', la);
  garder('exp', (e) => objet(e) && !!DONJONS[e.d] && nombre(e.debut) && nombre(e.fin) && nombre(e.dur) && Array.isArray(e.equipe) && e.equipe.every(la) && nombre(e.m) && nombre(e.butin) && combatLisible(e));
  s.recrues.liste.filter((c) => objet(c) && objet(c.def)).forEach((c) => nettoyer(c.def));
  { const l = s.recrues.liste.filter((c) => objet(c) && objet(c.def) && a(CLASSES, c.def.classe) && a(TALENTS, c.def.talent) && nombre(c.niv)); if (l.length !== s.recrues.liste.length) refaire(s.recrues, 'liste', l); }
  for (const k of TYPES_VENDUS) for (const set in s.boutique.armes[k]) { const x = s.boutique.armes[k][set]; facon(x); if (x && !(objet(x) && jets(x.jets) && QUALITES[x.q])) { delete s.boutique.armes[k][set]; n++; } }
  /* Version 5 : commandes, poinçons, bilan et but d'« Équiper vite ». */
  if (!nombre(s.commandes.fin) || !Array.isArray(s.commandes.liste)) refaire(s, 'commandes', neuve.commandes);
  s.commandes.liste.forEach(facon);
  const voulu = { qualite: (v) => Number.isInteger(v) && v > 0 && !!QUALITES[v], facon: (v) => a(FACONS, v) && v !== 'equilibree', plus: (v) => Number.isInteger(v) && v > 0 && v <= COMMANDES.plus };
  const commande = (c) => piece(c) && SETS[c.set].slots.includes(c.slot) && (c.slot !== 'arme' || ARMES_TYPES[c.type].forge) && a(voulu, c.but) && voulu[c.but](c.val) && cout(c.gain) && Object.keys(c.gain).length > 0;
  { const l = s.commandes.liste.filter(commande).slice(0, COMMANDES.nb); if (l.length !== s.commandes.liste.length) refaire(s.commandes, 'liste', l); l.filter((c) => c.garde).slice(1).forEach((c) => { delete c.garde; n++; }); }
  s.poincons.forEach((x, i) => { if (x !== 0 && x !== 1) refaire(s.poincons, i, 0); }); for (const k in neuve.bilan) if (!nombre(s.bilan[k])) refaire(s.bilan, k, 0);
  if (!['force', 'butin'].includes(s.but)) refaire(s, 'but', 'force');
  if (s.rachat && Array.isArray(s.rachat.objets)) s.rachat.objets.forEach(facon);
  if (s.rachat) { const r = s.rachat; if (!objet(r) || !Array.isArray(r.objets) || !r.objets.every((o) => entiere(o) && nombre(o.plus) && nombre(o.id)) || !cout(r.mats) || !cout(r.gain) || !Object.keys(r.gain).length) refaire(s, 'rachat', null); }
  if (!DONJONS[s.ouvert - 1]) refaire(s, 'ouvert', Math.max(1, Math.min(DONJONS.length, Math.floor(s.ouvert)))); if (!DONJONS[s.sel]) refaire(s, 'sel', 0);
  return n;
}
/* Lit une partie enregistrée. Lève une erreur si elle est illisible, plus récente que le jeu, ou sans aventuriers. */
function lirePartie(texte) {
  const s = JSON.parse(texte);
  if (!s || !(s.v >= 2 && s.v <= 6) || !Array.isArray(s.heros) || !s.heros.length) throw new Error('partie illisible');
  if (!Number.isFinite(s.t)) s.t = Date.now();
  migrer(s); if (!s.heros.every((h) => h && h.def && Object.hasOwn(CLASSES, h.def.classe))) throw new Error('partie illisible');
  return { s, repare: reparer(s) };
}

/* ---------- Statistiques et force d'une équipe ---------- */
/* Bonus cumulé pour n pièces portées, en part des statistiques de la panoplie. */
const bonusPieces = (set, n) => { const l = SETS[set].petite ? BONUS_PETITE : BONUS_GRANDE; return l[Math.min(n, l.length - 1)]; };
function bonusSet(gear) {
  const n = {}, b = {};
  Object.values(gear).forEach((o) => { n[o.set] = (n[o.set] || 0) + 1; });
  for (const set in n) if (n[set] > 1) for (const st in SETS[set].s) b[st] = (b[st] || 0) + SETS[set].s[st] * bonusPieces(set, n[set]);
  return { n, b };
}
function statsHeros(h, gear = Object.fromEntries(Object.entries(S.heros[h].gear).map(([s, id]) => [s, S.objets[id]]))) {
  const H = S.heros[h], t = { vie: 40 + 6 * H.niv, precision: 5, critique: 5, butin: 0 };
  for (const st in STATS) t[st] = (t[st] || 0) + (H.alloc[st] || 0) * (POINT[st] || 0);
  Object.values(gear).forEach((o) => { for (const st in o.jets) t[st] += valeurLigne(o, st); });
  const { b } = bonusSet(gear); for (const st in b) t[st] += b[st];
  /* Le talent passe avant la classe : la précision de l'œil vif compte pour le critique de l'archer. */
  const tal = TALENTS[H.def.talent]; if (tal && tal.fx) tal.fx(t); CLASSES[H.def.classe].fx(t);
  for (const st in t) t[st] = Math.round(t[st]);
  Object.values(RES).forEach((r) => { t[r] = Math.min(75, t[r]); }); t.critique = Math.min(100, t.critique);
  return t;
}
/* ---------- Codex ---------- */
const palier = (d, id) => (CONNUS_DEPART.includes(d) && !!id) || S.codex[d] >= PALIERS.find((p) => p.id === id).n;
const bonusCodex = (d, quoi) => PALIERS.reduce((a, p) => a + (p[quoi] && S.codex[d] >= p.n ? p[quoi] : 0), 0);
function tuer(d, n) {
  const avant = S.codex[d]; S.codex[d] += n;
  PALIERS.forEach((p) => { if (avant < p.n && S.codex[d] >= p.n && !(p.id && CONNUS_DEPART.includes(d))) noter(`Codex, ${DONJONS[d].nom} : ${p.t.toLowerCase()}.`); });
}

/* connu : ce que le codex cache encore compte pour 1, pour ne pas trahir le secret. */
const facteur = (d, e, boss, connu) => { const su = (id) => !connu || palier(d, id); return (boss ? DONJONS[d].faibleBoss : DONJONS[d].faible) === e && su(boss ? 'boss' : 'faible') ? 1.5 : DONJONS[d].resiste === e && su('boss') ? 0.5 : 1; };
const codexSu = (d) => palier(d, 'faible') && palier(d, 'boss');
/* Le héros attaque avec son élément le plus efficace, choisi à part contre les monstres et contre le boss. */
function meilleurElement(h, st, d, boss, connu) {
  let best = { v: 0, e: null };
  for (const e in ELEMENTS) { const v = (4 + S.heros[h].niv + st[e]) * (S.heros[h].def.el === e ? AFFINITE : 1) * (1 + st.critique / 100) * facteur(d, e, boss, connu); if (v > best.v) best = { v, e }; }
  return best;
}
/* Dégâts moyens sur tout le donjon. Les temps passés contre les monstres et contre le boss s'additionnent, pas les dégâts. */
const cadence = (mob, boss) => 1 / ((1 - PART_BOSS) / mob + PART_BOSS / boss);
function degats(h, st, d, connu) {
  const a = meilleurElement(h, st, d, false, connu), b = meilleurElement(h, st, d, true, connu);
  const { classe, talent } = S.heros[h].def, k = (1 + bonusCodex(d, 'degats')) * (CLASSES[classe].degats || 1) * ((TALENTS[talent] || {}).degats || 1); a.v *= k; b.v *= k;
  return { mob: a, boss: b };
}
const seuilsDe = (d, m) => Object.fromEntries(Object.entries(DONJONS[d].seuils).map(([k, v]) => [k, Math.round(Math.min(k[0] === 'r' ? 70 : k === 'critique' ? 90 : 1e9, v * (1 + 0.12 * m)))]));
/* ---------- Combat ---------- */
/* Suite de nombres au hasard tirée d'une graine : le même combat se rejoue à l'identique, à l'écran comme au retour. */
function suiteHasard(g) { return () => { g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* eq : pour chaque aventurier, dégâts contre les monstres, dégâts contre le boss et vie, en part de ce que demande le donjon.
   L'équipe frappe, puis les monstres ripostent sur un aventurier debout, le plus souvent le plus solide, qui protège ainsi les autres. À zéro, il tombe et ne frappe plus.
   salles : pour chaque salle, l'état après chaque tour (v : vie des monstres de 1 à 0, pv : vie de chacun). */
function combattre(eq, graine) {
  const C = COMBAT, r = suiteHasard(graine), unite = C.tours * 4 / (1 - PART_BOSS), salles = [], pv = eq.map((x) => x[2]);
  const coup = ([p, x], ecart) => (r() < p ? x : (1 - p * x) / (1 - p)) * (1 + ecart * (2 * r() - 1)), debout = () => pv.some((x) => x > 0);
  while (salles.length < SALLES && debout()) {
    const boss = salles.length === SALLES - 1, total = boss ? PART_BOSS : (1 - PART_BOSS) / 4, tours = []; let v = total; salles.push(tours);
    while (v > 0 && debout()) {
      let d = 0; eq.forEach((x, i) => { if (pv[i] > 0) d += x[boss ? 1 : 0] / unite * coup(C.critique, C.ecart[0]); });
      /* Achevés en cours de tour, les monstres ne rendent que la part du coup déjà portée, et ce dernier coup ne fait tomber personne. */
      const part = Math.min(1, v / d), vifs = pv.map((_, i) => i).filter((i) => pv[i] > 0), poids = (i) => pv[i] ** 2; let c = r() * vifs.reduce((a, i) => a + poids(i), 0), k = 0; while (k < vifs.length - 1 && (c -= poids(vifs[k])) > 0) k++;
      const h = vifs[k], reste = pv[h] - part * C.degats / unite * coup(C.violent, C.ecart[1]); v -= d; pv[h] = Math.max(v > 0 ? 0 : pv[h] * 0.05, reste);
      tours.push({ v: Math.max(0, v / total), pv: [...pv] });
    }
  }
  return { gagne: debout(), salles };
}
const combats = new WeakMap(); /* combats déjà joués */
function combatDe(e) { if (!combats.has(e.combat)) combats.set(e.combat, combattre(e.combat.eq, e.combat.graine)); return combats.get(e.combat); }
/* Une équipe vaincue rentre dès la salle où elle tombe. */
const partCombat = (e) => { const c = combatDe(e); return c.gagne ? 1 : c.salles.length / SALLES; }, finCombat = (e) => e.debut + e.dur * partCombat(e), retourPrevu = (e) => e.debut + e.dur;
const combatLisible = (e) => { const c = e.combat; return !!c && Number.isInteger(c.graine) && Array.isArray(c.eq) && c.eq.length > 0 && c.eq.length === e.equipe.length && c.eq.every((x) => Array.isArray(x) && x.length === 3 && x.every((v) => typeof v === 'number' && v > 0.0001 && v < 1e6)); };
const reussite = (r) => { const x = (r - 0.7) / 0.05, i = Math.floor(x); return x <= 0 ? 0 : i >= COURBE.length - 1 ? 1 : COURBE[i] + (COURBE[i + 1] - COURBE[i]) * (x - i); };
/* Où en est le combat à l'instant t : salle, marche entre deux salles, vie des monstres et de chaque aventurier, de 1 à 0. */
function etatCombat(e, t) {
  const c = combatDe(e), p = Math.max(0, Math.min(SALLES - 0.001, (t - e.debut) / e.dur * SALLES)), salle = Math.min(c.salles.length - 1, Math.floor(p)), u = p - salle, L = c.salles[salle], x = Math.max(0, Math.min(1, (u - 0.25) / 0.65)) * L.length, i = Math.min(L.length - 1, Math.floor(x)), z = Math.min(1, x - i);
  const avant = i ? L[i - 1] : { v: 1, pv: salle ? c.salles[salle - 1][c.salles[salle - 1].length - 1].pv : e.combat.eq.map((h) => h[2]) }, entre = (a, b) => a + (b - a) * z, pv = L[i].pv.map((b, h) => entre(avant.pv[h], b)), somme = (l) => l.reduce((a, b) => a + b, 0);
  return { salle, u, monstres: entre(avant.v, L[i].v), pv: pv.map((v, h) => v / e.combat.eq[h][2]), vie: somme(pv) / somme(e.combat.eq.map((h) => h[2])) };
}

function force(equipe, d, m = 0, remplace = {}, connu = false) {
  if (!equipe.length) return { r: 0, brute: 0, chance: 0, dur: DONJONS[d].dur, seuils: [], butin: 0, frappe: 0, detail: [] };
  const st = equipe.map((h) => remplace[h] || statsHeros(h)), D = DONJONS[d], F = FORCE[d] || { pv: 1, att: 1 }, k = MENACE_DUR[m];
  const soin = 1 + equipe.reduce((a, h) => a + (CLASSES[S.heros[h].def.classe].equipe || 0), 0);
  const detail = equipe.map((h, i) => ({ h, st: st[i], ...degats(h, st[i], d, connu), pv: soin * st[i].vie / (1 - st[i][RES[D.att]] / 100) }));
  const total = (l) => l.reduce((a, b) => a + b, 0), frappe = cadence(total(detail.map((x) => x.mob.v)), total(detail.map((x) => x.boss.v)));
  let r = Math.sqrt((frappe / (F.pv * k)) * (detail.reduce((a, x) => a + x.pv, 0) / (F.att * k)));
  const brute = r, moy = (s) => st.reduce((a, x) => a + x[s], 0) / st.length;
  /* Un seuil manqué écrase la force de l'équipe : ces statistiques sont indispensables. */
  const seuils = Object.entries(seuilsDe(d, m)).map(([s, v]) => { const a = moy(s), ok = Math.round(a) >= v; if (!ok) r *= Math.max(0, a / v) ** 1.5; return { s, v, a: Math.round(a), ok }; });
  return { r, brute, chance: reussite(r), dur: Math.round(D.dur * Math.max(0.6, Math.min(1, 1.05 / Math.max(0.01, r)))), seuils, butin: moy('butin'), frappe, detail };
}

/* Ce que la guilde peut prévoir avec ce que dit le codex : tout ce qui s'affiche passe par là. Seul partir() connaît la vraie force. */
const estimer = (equipe, d, m = 0, remplace = {}) => force(equipe, d, m, remplace, true);

/* Ce qui freine le plus une équipe : la statistique indispensable la plus loin du compte, sinon les dégâts ou l'encaisse. null si tout va bien. */
function diagnostic(f, d) {
  const s = f.seuils.filter((x) => !x.ok).sort((a, b) => a.a / a.v - b.a / b.v)[0];
  if (s) return { quoi: 'seuil', s: s.s, a: s.a, v: s.v, manque: s.v - s.a };
  if (!f.detail.length || f.chance >= 1) return null;
  return { quoi: f.frappe / FORCE[d].pv < f.detail.reduce((a, x) => a + x.pv, 0) / FORCE[d].att ? 'degats' : 'encaisse' };
}
const tenue = (h) => Object.fromEntries(Object.entries(S.heros[h].gear).map(([s, id]) => [s, S.objets[id]]));
/* L'équipe avec laquelle un héros part, ou est parti. Seul s'il n'est dans aucune. */
const equipeDe = (h) => (S.equipe.includes(h) ? S.equipe : (S.exp.find((e) => e.equipe.includes(h)) || { equipe: [h] }).equipe);
/* Ce que change une pièce portée à la place de l'actuelle (o absent : on retire) : statistiques, panoplies, force et réussite. */
function comparer(h, slot, o, d, m = 0) {
  const g0 = tenue(h), g1 = { ...g0 }; if (o) g1[slot] = o; else delete g1[slot];
  const a = statsHeros(h, g0), b = statsHeros(h, g1), n0 = bonusSet(g0).n, n1 = bonusSet(g1).n, eq = equipeDe(h);
  return { ecarts: Object.keys(STATS).filter((st) => a[st] !== b[st]).map((st) => ({ st, v: b[st] - a[st] })),
    panoplies: [...new Set([...Object.keys(n0), ...Object.keys(n1)])].map((set) => ({ set: +set, avant: n0[set] || 0, apres: n1[set] || 0 })).filter((x) => x.avant !== x.apres && Math.max(x.avant, x.apres) > 1),
    f0: estimer(eq, d, m), f1: estimer(eq, d, m, { [h]: b }) };
}

/* ---------- Équipement rapide ---------- */
/* Butin par heure attendu, par rapport à une équipe sans bonus qui réussit toujours. */
const noteButin = (f, d) => (0.2 + 0.8 * f.chance) * (1 + f.butin / 100) * DONJONS[d].dur / f.dur;
/* Note une tenue pour un donjon : la force, réduite en douceur par chaque statistique indispensable qui manque, ou le butin par heure. */
function noteTenue(equipe, d, m, h, gear, but = 'force') {
  const f = estimer(equipe, d, m, { [h]: statsHeros(h, gear) });
  return (but === 'butin' ? noteButin(f, d) : f.seuils.reduce((n, s) => n * (0.15 + 0.85 * Math.min(1, s.a / s.v)) ** 1.5, f.brute)) + f.r * 1e-6;
}
/* Cherche la meilleure tenue avec le stock et ce que le héros porte déjà, bonus de panoplie compris. aussi : autres tenues de départ. */
function chercherTenue(h, eq, d, m, but, aussi = []) {
  const porte = tenue(h), choix = {}, note = (g) => noteTenue(eq, d, m, h, g, but), departs = [porte, {}, ...aussi];
  Object.keys(SLOTS).forEach((s) => { choix[s] = libres(s, h).filter((o) => peutPorter(h, o)); if (porte[s]) choix[s].push(porte[s]); });
  /* Une panoplie complète peut battre la somme de ses pièces : chacune sert aussi de point de départ. */
  [...new Set(Object.values(choix).flat().map((o) => o.set))].sort((a, b) => SETS[b].rang - SETS[a].rang).slice(0, 6).forEach((set) => {
    const g = { ...porte }; Object.keys(SLOTS).forEach((s) => { const o = choix[s].filter((x) => x.set === set).sort((a, b) => jetMoyen(b) + b.plus - jetMoyen(a) - a.plus)[0]; if (o) g[s] = o; }); departs.push(g);
  });
  let mieux = { g: porte, n: note(porte) };
  departs.forEach((dep) => {
    let g = { ...dep }, n = note(g);
    for (let tour = 0, change = true; change && tour < 4; tour++) { change = false; for (const s in SLOTS) for (const o of choix[s]) { if (g[s] === o) continue; const e = { ...g, [s]: o }, x = note(e); if (x > n * 1.000001) { g = e; n = x; change = true; } } }
    if (n > mieux.n * 1.000001) mieux = { g, n };
  });
  return mieux.g;
}
/* Équipe un héros pour la force ou pour le butin. Sous cette réussite, on garde la tenue de force : c'est le repli. */
const BUTIN_CHANCE = 0.5;
function equiperVite(h, d, m = 0, but = S.but, eq = equipeDe(h)) {
  const H = S.heros[h], avant = H.gear; let g = chercherTenue(h, eq, d, m, 'force'), repli = false;
  if (but === 'butin') { repli = estimer(eq, d, m, { [h]: statsHeros(h, g) }).chance < BUTIN_CHANCE; if (!repli) g = chercherTenue(h, eq, d, m, 'butin', [g]); }
  H.gear = Object.fromEntries(Object.keys(SLOTS).filter((s) => g[s]).map((s) => [s, g[s].id]));
  return { change: Object.keys(SLOTS).some((s) => avant[s] !== H.gear[s]), repli };
}
/* La même chose pour toute une équipe : la force d'abord, puis le butin si elle est assez sûre d'elle. change : les héros qui ont changé. */
function equiperEquipe(l, d, m = 0, but = S.but) {
  if (l.length === 1) { const r = equiperVite(l[0], d, m, but); return { change: r.change ? [...l] : [], repli: r.repli }; }
  const avant = l.map((h) => S.heros[h].gear), note = () => noteButin(estimer(l, d, m), d), n0 = l.length ? note() : 0; let repli = false;
  l.forEach((h) => equiperVite(h, d, m, 'force', l));
  if (but === 'butin' && l.length) {
    repli = estimer(l, d, m).chance < BUTIN_CHANCE; if (!repli) { l.forEach((h) => equiperVite(h, d, m, 'butin', l)); if (n0 >= note()) l.forEach((h, i) => { S.heros[h].gear = avant[i]; }); }
  }
  return { change: l.filter((h, i) => Object.keys(SLOTS).some((s) => avant[i][s] !== S.heros[h].gear[s])), repli };
}
/* La pièce à forger, ou à acheter, qui aiderait le plus un héros : null si aucune ne fait gagner plus de 2 %. */
const POINT_FAIBLE = 0.02;
function pointFaible(h, d, m = 0) {
  const eq = equipeDe(h), g = tenue(h), n0 = noteTenue(eq, d, m, h, g), type = def(h).arme; let mieux = null;
  const essai = (o, achat) => { const gain = noteTenue(eq, d, m, h, { ...g, [o.slot]: o }) / n0 - 1; if (gain > POINT_FAIBLE && !(mieux && mieux.gain >= gain)) mieux = { slot: o.slot, set: o.set, ...(o.type ? { type: o.type } : {}), achat, gain }; };
  for (const slot in SLOTS) {
    if (slot === 'arme' && !ARMES_TYPES[type].forge) { for (const set in S.boutique.armes[type]) { const a = S.boutique.armes[type][set]; if (a && S.or >= PRIX_ARME[set]) essai({ set: +set, slot, type, plus: 0, ...a }, true); } continue; }
    SETS.forEach((_, set) => { if (forgeable(set, slot)) essai({ set, slot, ...(slot === 'arme' ? { type } : {}), plus: 0, jets: Object.fromEntries(lignes(set, slot).map((st) => [st, 0.5])) }, false); });
  }
  return mieux;
}

/* ---------- Expéditions ---------- */
const xpPour = (n) => Math.round(9 * n ** 1.9);
const coutReset = (h) => ({ or: Math.round(12 * S.heros[h].niv ** 1.6) });
const enRoute = (h) => S.exp.some((e) => e.equipe.includes(h));
const expMax = () => 1 + am('cartes');
/* Un héros trop fort pour un donjon n'y apprend presque plus rien. */
const freinXp = (h, d, m) => Math.max(0.05, Math.min(1, 1 - (S.heros[h].niv - DONJONS[d].niv - 4 - 3 * m) * 0.12));
/* pieces : ce que l'équipe emporte. vue : réussite estimée au départ, la seule qu'on montre. */
function partir(d, m, equipe, boucle, t) {
  const st = Object.fromEntries(equipe.map((h) => [h, statsHeros(h)])), f = force(equipe, d, m, st), p = f.r / f.brute, k = MENACE_DUR[m], part = (x) => Math.max(0.001, Math.round(x * p / k * 1e4) / 1e4);
  /* L'état de chacun au départ et la graine fixent le combat. Une statistique indispensable qui manque réduit les dégâts et la vie. */
  const e = { d, m, equipe, boucle, debut: t, dur: f.dur, butin: f.butin, vue: estimer(equipe, d, m, st).chance, pieces: equipe.flatMap((h) => Object.values(S.heros[h].gear)),
    combat: { graine: Math.floor(hasard() * 4294967296), eq: f.detail.map((x) => [part(x.mob.v / FORCE[d].pv), part(x.boss.v / FORCE[d].pv), part(x.pv / FORCE[d].att)]) } };
  e.fin = finCombat(e); S.exp.push(e);
}
function gagnerXp(h, x) {
  const H = S.heros[h]; H.xp += x * (1 + ((TALENTS[H.def.talent] || {}).xp || 0));
  while (H.xp >= xpPour(H.niv)) { H.xp -= xpPour(H.niv); H.niv++; H.pts += PTS_NIVEAU; noter(`${def(h).n} passe niveau ${H.niv} : ${PTS_NIVEAU} points à répartir.`); }
}
const chancePlan = (d, butin = 0) => Math.min(1, DONJONS[d].plan * (1 + 0.1 * am('biblio')) * (1 + butin / 100));
const manquants = (set) => SETS[set].slots.filter((s) => !S.plans[set + '-' + s]);
const plansManquants = (d) => manquants(d + 1), petitsManquants = (d) => manquants(GRANDES + d);

/* ---------- Butin ---------- */
const niveauxDe = (g) => Object.keys(AMELIOS).filter((k) => AMELIOS[k].g === g && !AMELIOS[k].sansRare).reduce((a, k) => a + am(k), 0);
const bonusRare = (niv) => (1 + RARE_FORGE * niveauxDe('forge')) * (1 + RARE_GUILDE * niveauxDe('guilde')) * (1 + RARE_NIVEAU * niv);
/* Table complète d'un donjon : chance en % par monstre, de base et avec les bonus de l'équipe. */
function tableButin(d, m = 0, butin = 0, niv = 1) {
  const D = DONJONS[d], k = (1 + 0.6 * m) * (1 + butin / 100) * (1 + bonusCodex(d, 'butin')), base = { ...Object.fromEntries(Object.entries(D.metal).map(([x, n]) => [x, n / D.tues * 100])), ['mat' + d]: D.mat / D.tues * 100 };
  for (const x in EXTRAS[d]) base[x] = (base[x] || 0) + EXTRAS[d][x];
  return Object.entries(base).map(([x, p]) => ({ k: x, base: p, p: p * k * (p < RARE ? bonusRare(niv) : 1) })).sort((a, b) => b.base - a.base);
}
function tirage(n, p) { const sur = Math.floor(p), reste = p - sur; let t = n * sur; for (let i = 0; i < n; i++) if (hasard() < reste) t++; return t; }
const niveauMoyen = (equipe) => (equipe.length ? equipe.reduce((a, h) => a + S.heros[h].niv, 0) / equipe.length : 1);
function raconter(d, quoi, R) { const texte = recit(d, quoi); if (texte) { noter(texte); R.recits.push({ d, quoi, texte }); } }
const salleTxt = (d, n) => (n === SALLES ? `face au boss, ${DONJONS[d].boss}` : `en salle ${n}`);
function resoudre(e, R) {
  const D = DONJONS[e.d], C = combatDe(e), gagne = C.gagne, part = partCombat(e), k = (gagne ? 1 : 0.2 * part) * (1 + 0.6 * e.m), b = k * (1 + e.butin / 100) * (1 + bonusCodex(e.d, 'butin'));
  const gains = {}; R.retour = { d: e.d, gagne, salle: C.salles.length, boucle: e.boucle, gains };
  const gain = (c, n) => { if (n > 0) { ajouter(c, n); R.gains[c] = (R.gains[c] || 0) + n; gains[c] = (gains[c] || 0) + n; } };
  R.nb++; R.change = true; gain('or', Math.floor(D.or * b * (1 + 0.1 * am('comptoir')) + hasard()));
  tableButin(e.d, e.m, e.butin, niveauMoyen(e.equipe)).forEach((x) => gain(x.k, tirage(D.tues, x.p / 100 * (gagne ? 1 : 0.2 * part))));
  tuer(e.d, Math.ceil(D.tues * (gagne ? 1 : 0.4 * part)));
  e.equipe.forEach((h) => gagnerXp(h, D.xp * (gagne ? 1 : 0.4 * part) * (1 + 0.4 * e.m) * (1 + 0.1 * am('terrain')) * freinXp(h, e.d, e.m)));
  if (!gagne) { if (!e.boucle) noter(`${D.n} : l'équipe est tombée ${salleTxt(e.d, C.salles.length)}.`); return false; }
  if (!S.victoires[e.d]) { raconter(e.d, 'victoire', R); if (e.d === DONJONS.length - 1) S.bilan.fin = e.fin; }
  R.victoires++; S.victoires[e.d] = (S.victoires[e.d] || 0) + 1;
  if (S.ouvert === e.d + 1 && S.ouvert < DONJONS.length) { S.ouvert++; noter(`Nouveau donjon : ${DONJONS[e.d + 1].n}.`); raconter(e.d + 1, 'decouverte', R); }
  if (e.m === MENACE_MAX && !S.poincons[e.d]) { S.poincons[e.d] = 1; R.poincons.push(e.d); noter(`${D.n} : ton poinçon est posé, ${nbPoincons()} sur ${DONJONS.length}.`); if (maitreGuilde()) noter('Tous tes poinçons sont posés : te voilà Maître de la guilde.'); }
  if (e.m === S.menace[e.d] && e.m < MENACE_MAX) { S.menace[e.d]++; if (e.m) noter(`${D.n} : menace ${e.m + 1} débloquée.`); }
  const p = chancePlan(e.d, e.butin), manque = plansManquants(e.d);
  if (manque.length && hasard() < p) { const s = manque[Math.floor(hasard() * manque.length)]; S.plans[e.d + 1 + '-' + s] = 1; const t = `${SLOTS[s].n} ${SETS[e.d + 1].n}`; R.plans.push(t); noter(`${maj(D.boss)} laisse tomber un plan : ${t}.`); }
  const petits = petitsManquants(e.d), pp = GRANDES + e.d;
  if (petits.length && hasard() < p * PART_PETITE) { const s = petits[Math.floor(hasard() * petits.length)]; S.plans[pp + '-' + s] = 1; const t = `${SLOTS[s].n} ${SETS[pp].n}`; R.plans.push(t); noter(`Plan trouvé dans ${D.n.replace(/^L/, 'l')} : ${t}.`); }
  if (!S.plansPlus[e.d] && hasard() < p / 3) { S.plansPlus[e.d] = 1; R.plans.push(`renforcement jusqu'à +${plusMax()}`); noter(`${maj(D.boss)} laisse tomber un plan de renforcement : tu peux renforcer jusqu'à +${plusMax()}.`); }
  if (!e.boucle) noter(`${D.n} : victoire.`);
  return true;
}
/* ---------- Poinçons et bilan ---------- */
const maitreGuilde = () => nbPoincons() === DONJONS.length;
/* Le donjon le plus bas où il reste un poinçon à poser, -1 s'il n'y en a plus. */
const prochainPoincon = () => S.poincons.indexOf(0);
const bilanAVoir = () => !!S.victoires[DONJONS.length - 1] && !S.bilan.vu;
/* jours : null si le début ou la fin est inconnu. */
const bilan = () => { const { debut, fin, chefs, livrees } = S.bilan, somme = (l) => l.reduce((a, b) => a + b, 0); return { jours: debut && fin ? Math.max(1, Math.round((fin - debut) / (24 * HEURE))) : null, victoires: somme(Object.values(S.victoires)), monstres: somme(S.codex), pieces: S.nid - 1, chefs, livrees, reste: DONJONS.length - nbPoincons(), prochain: prochainPoincon() }; };

const rapportVide = () => ({ nb: 0, victoires: 0, gains: {}, faits: [], plans: [], recits: [], poincons: [], dit: [], retour: null, change: false });
/* Fait passer le temps jusqu'à "t", page ouverte ou fermée. */
function avancer(t) {
  /* L'horloge de l'appareil a reculé : on décale les échéances d'autant, sinon tout resterait bloqué. */
  if (t < S.t) { const recul = S.t - t; S.exp.forEach((e) => { e.debut -= recul; e.fin -= recul; }); S.boutique.fin -= recul; S.recrues.fin -= recul; S.commandes.fin -= recul; ['debut', 'fin'].forEach((k) => { if (S.bilan[k]) S.bilan[k] -= recul; }); }
  const R = rapportVide(), depuis = Math.min(S.t, t); let la = depuis; S.t = t;
  /* Forge et expéditions avancent dans l'ordre des dates : une pièce ne sert qu'une fois finie. */
  const forgerJusqua = (x) => { while (S.file.length) { const f = S.file[0], reste = Math.max(0, f.besoin - f.fait); if (la + reste > x) { f.fait += x - la; break; } la += reste; S.file.shift(); finirForge(f, R); } la = x; };
  for (let garde = 0; garde < 20000; garde++) {
    const e = S.exp.filter((x) => x.fin <= t).sort((a, b) => a.fin - b.fin)[0]; if (!e) break;
    forgerJusqua(Math.max(la, e.fin)); S.exp.splice(S.exp.indexOf(e), 1); resoudre(e, R);
    if (e.boucle && e.fin < depuis + ENCHAINE_MAX) partir(e.d, e.m, e.equipe, true, e.fin);
    else { if (e.boucle) noter(`${DONJONS[e.d].n} : l'équipe se repose après ${ENCHAINE_MAX / HEURE} h sans nouvelles de toi.`); if (!S.equipe.some((h) => !enRoute(h))) S.equipe = [...e.equipe]; }
  }
  forgerJusqua(t); if (t >= S.boutique.fin) R.change = true;
  garnirBoutique(t); if (garnirBureau(t)) R.change = true; if (garnirCommandes(t)) R.change = true;
  return R;
}
