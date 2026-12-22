/* Règles du jeu, sans affichage. S est l'état de la partie. */
let S;
let hasard = Math.random;

/* Description d'un aventurier : nom, classe, élément, apparence, talent. */
const def = (h) => { const d = S.heros[h].def, c = CLASSES[d.classe]; return { habit: HABITS[d.classe], talent: 'aucun', ...d, arme: c.arme, job: c.n[d.f ? 1 : 0], coiffe: c.coiffe }; };
const nouveauHeros = (d) => ({ def: d, niv: 1, xp: 0, pts: 0, alloc: {}, gear: {} });
const nouvellePartie = (t = Date.now()) => ({
  v: 4, t, or: 60, metal: { fer: 26, acier: 0, mithril: 0, adamant: 0, orichalque: 0 }, mats: MATS.map(() => 0), essence: 0,
  am: {}, heros: [nouveauHeros(HEROS[0]), nouveauHeros(HEROS[1])], objets: {}, nid: 1, file: [], exp: [],
  plans: { '0-arme': 1, '0-heaume': 1, '0-armure': 1, '0-bottes': 1, '0-anneau': 1 }, plansPlus: {},
  ouvert: 1, menace: DONJONS.map(() => 0), victoires: {}, sel: 0, selM: 0, equipe: [0, 1], journal: [], intro: 0,
  boutique: boutiqueVide(t), recrues: { fin: 0, niveau: 0, liste: [] }, rachat: null, codex: DONJONS.map(() => 0),
});
const am = (k) => S.am[k] || 0;
const noter = (t) => { S.journal.unshift(t); S.journal.length = Math.min(S.journal.length, 8); };
const stock = (k) => (k === 'or' ? S.or : k === 'essence' ? S.essence : k.startsWith('mat') ? S.mats[+k.slice(3)] : S.metal[k]);
const ajouter = (k, v) => { if (k === 'or') S.or += v; else if (k === 'essence') S.essence += v; else if (k.startsWith('mat')) S.mats[+k.slice(3)] += v; else S.metal[k] += v; };
const peutPayer = (c) => Object.entries(c).every(([k, v]) => stock(k) >= v);
const payer = (c) => Object.entries(c).forEach(([k, v]) => ajouter(k, -v));
/* Ce qu'il manque pour payer un coût : vide si on peut payer. */
const manqueCout = (c) => Object.fromEntries(Object.entries(c).filter(([k, v]) => stock(k) < v).map(([k, v]) => [k, v - stock(k)]));
const maj = (t) => t[0].toUpperCase() + t.slice(1);
const nomRes = (k, n = 2) => (k.startsWith('mat') ? (n < 2 ? MATS_UN : MATS)[+k.slice(3)] : k);

/* ---------- Objets ---------- */
/* Valeur maximale d'une ligne de statistique, avant renforcement. */
const budget = (set, slot, st) => SETS[set].s[st] * SLOTS[slot].p[famille(st)];
const lignes = (set, slot) => Object.keys(SETS[set].s).filter((st) => budget(set, slot, st) >= 1);
const valeurLigne = (o, st, jet = o.jets[st]) => Math.max(1, Math.round(budget(o.set, o.slot, st) * (0.6 + 0.4 * jet) * (o.eveil ? EVEIL : 1) * (1 + PLUS_EFFET * o.plus)));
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
const tempsForge = (set, slot) => METAUX[SETS[set].metal].t * (SLOTS[slot].metal / 5) * 0.88 ** am('enclume');
const forgeable = (set, slot) => SETS[set].slots.includes(slot) && !!S.plans[set + '-' + slot] && MK.indexOf(SETS[set].metal) <= am('foyer');
const gainFonte = (o) => ({ essence: 1 + SETS[o.set].rang + o.plus, [SETS[o.set].metal]: Math.floor(SLOTS[o.slot].metal * (0.4 + 0.15 * o.plus * (o.plus + 1) / 2)) });

const peutPorter = (h, o) => o.slot !== 'arme' || def(h).arme === o.type;

/* ---------- Qualité ---------- */
const maitrise = (set) => MAITRISE.outils * am('outils') + MAITRISE.enclume * am('enclume') + MAITRISE.foyer * Math.max(0, am('foyer') - MK.indexOf(SETS[set].metal));
function chancesQualite(m) { const p = QUALITES.map((q, i) => q.poids * (1 + m / 100) ** i), t = p.reduce((a, b) => a + b, 0); return p.map((x) => x / t); }
function tirerQualite(m) { let r = hasard(); const c = chancesQualite(m); for (let i = 0; i < c.length; i++) { r -= c[i]; if (r < 0) return i; } return c.length - 1; }
const tirerJet = (q) => { const [a, b] = QUALITES[q].jets; return a + (b - a) * hasard(); };
const tirerJets = (set, slot, q) => Object.fromEntries(lignes(set, slot).map((st) => [st, tirerJet(q)]));
const qualiteDepuis = (jets) => { const v = Object.values(jets), m = v.reduce((a, b) => a + b, 0) / v.length; return m >= 0.93 ? 4 : m >= 0.76 ? 3 : m >= 0.52 ? 2 : m >= 0.27 ? 1 : 0; };
function retremper(o, st) { const c = coutRetrempe(o); if (!peutPayer(c)) return false; payer(c); o.retrempes = (o.retrempes || 0) + 1; o.jets[st] = tirerJet(o.q); return true; }

/* Sublimer : un éclat d'étoile fait monter la qualité d'un cran. Éveiller : un cœur ancien renforce toute la pièce, une seule fois. */
const COUT_SUBLIME = { [M.etoile]: 1 }, COUT_EVEIL = { [M.coeur]: 1 };
function sublimer(o) { if (o.q >= QUALITES.length - 1 || !peutPayer(COUT_SUBLIME)) return false; payer(COUT_SUBLIME); o.q++; Object.keys(o.jets).forEach((st) => { o.jets[st] = tirerJet(o.q); }); return true; }
function eveiller(o) { if (o.eveil || !peutPayer(COUT_EVEIL)) return false; payer(COUT_EVEIL); o.eveil = 1; return true; }

function lancerForge(set, slot, type) {
  const c = coutForge(set, slot);
  if (slot === 'arme' && !(ARMES_TYPES[type] && ARMES_TYPES[type].forge)) return false;
  if (!forgeable(set, slot) || S.file.length >= FILE_MAX || !peutPayer(c)) return false;
  payer(c); S.file.push({ set, slot, ...(slot === 'arme' ? { type } : {}), besoin: tempsForge(set, slot), fait: 0 });
  return true;
}
/* Ajoute une pièce au stock, et l'équipe si un aventurier de la bonne classe n'a rien à cet emplacement. */
function ranger(o) {
  o.id = S.nid++; S.objets[o.id] = o;
  const h = S.heros.findIndex((x, i) => !x.gear[o.slot] && peutPorter(i, o));
  if (h >= 0) S.heros[h].gear[o.slot] = o.id;
  return h;
}
function finirForge(f, R) {
  const q = tirerQualite(maitrise(f.set)), jets = tirerJets(f.set, f.slot, q);
  const o = { set: f.set, slot: f.slot, ...(f.type ? { type: f.type } : {}), plus: 0, q, jets }, h = ranger(o);
  const t = `${nomObjet(o)}, qualité ${QUALITES[q].n}${h >= 0 ? `, ${def(h).n} s'en équipe` : ', au stock'}.`; noter(t); R.dit.push(t);
  R.faits.push(`${nomObjet(o)} (${QUALITES[q].n})`); R.change = true;
  return o;
}
const porteur = (id) => S.heros.findIndex((h) => Object.values(h.gear).includes(id));
const libres = (slot) => Object.values(S.objets).filter((o) => (!slot || o.slot === slot) && porteur(o.id) < 0);

/* ---------- Boutique et revente ---------- */
const enVente = (k) => !JAMAIS_VENDUS.includes(k) && (k === 'fer' || DONJONS.some((d, i) => i < S.ouvert && (d.metal[k] || k === 'mat' + i || (+k.slice(3) >= DONJONS.length && EXTRAS[i][k]))));
const prixVente = (k) => Math.max(1, Math.floor(PRIX[k] * REVENTE));
const prixObjet = (o) => Math.max(1, Math.round(PRIX_ARME[SETS[o.set].rang] * REVENTE_OBJET * (0.5 + jetMoyen(o)) * (1 + 0.25 * o.plus)));
function acheter(k, n) { const c = PRIX[k] * n; if (!(n > 0) || !enVente(k) || S.or < c) return false; S.or -= c; ajouter(k, n); return true; }
function vendre(k, n) { n = Math.min(n, stock(k)); if (!(n > 0)) return 0; const or = n * prixVente(k); ajouter(k, -n); S.or += or; S.rachat = { fonte: 0, objets: [], mats: { [k]: n }, gain: { or } }; return or; }
/* Vendre ou fondre des pièces libres. S.rachat garde la dernière opération : l'annuler rend exactement ce qu'elle a rapporté. */
const cessible = (o) => !!o && !o.verrou && porteur(o.id) < 0;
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
  TYPES_VENDUS.forEach((type) => SETS.slice(0, GRANDES).forEach((_, set) => { if (armeDebloquee(set) && S.boutique.armes[type][set] === undefined) { const q = tirerQualite(MAITRISE_MARCHAND); S.boutique.armes[type][set] = { q, jets: tirerJets(set, 'arme', q) }; } }));
}
function acheterArme(type, set) {
  const a = S.boutique.armes[type][set]; if (!a || S.or < PRIX_ARME[set]) return null;
  S.or -= PRIX_ARME[set]; S.boutique.armes[type][set] = null; const o = { set, slot: 'arme', type, plus: 0, ...a }, h = ranger(o);
  noter(`${nomObjet(o)} : acheté à la boutique${h >= 0 ? `, ${def(h).n} s'en équipe` : ', au stock'}.`); return o;
}

/* ---------- Recrutement ---------- */
const lits = () => 3 + am('dortoir');
const niveauRecrue = () => Math.max(1, Math.floor(0.7 * S.heros.reduce((a, h) => a + h.niv, 0) / S.heros.length));
function tirerCandidat() {
  const au = (l) => l[Math.min(l.length - 1, Math.floor(hasard() * l.length))], B = BUREAU[am('bureau')];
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
  ['mats', 'menace', 'codex'].forEach((k) => neuve[k].forEach((_, i) => { if (!nombre(s[k][i])) refaire(s[k], i, 0); }));
  if (!nombre(s.boutique.fin) || !TYPES_VENDUS.every((k) => objet((s.boutique.armes || {})[k]))) refaire(s, 'boutique', neuve.boutique);
  if (!nombre(s.recrues.fin) || !Array.isArray(s.recrues.liste)) refaire(s, 'recrues', neuve.recrues);
  const piece = (o) => objet(o) && !!SETS[o.set] && a(SLOTS, o.slot) && (o.slot !== 'arme' || a(ARMES_TYPES, o.type)), jets = (j) => objet(j) && Object.keys(j).length > 0 && Object.entries(j).every(([st, v]) => a(STATS, st) && nombre(v));
  const entiere = (o) => piece(o) && jets(o.jets) && !!QUALITES[o.q];
  /* Une partie peut venir d'un texte collé : ce qui s'affiche tel quel (noms, niveaux) est vérifié aussi. */
  for (const k in s.am) if (!a(AMELIOS, k) || !Number.isInteger(s.am[k]) || s.am[k] < 0 || s.am[k] > AMELIOS[k].max) { delete s.am[k]; n++; }
  for (const k in s.victoires) if (!nombre(s.victoires[k])) { delete s.victoires[k]; n++; }
  const nettoyer = (d) => { const nom = String(d.n).replace(/[<>&"']/g, '').slice(0, 24); if (d.n !== nom) refaire(d, 'n', nom); if (!a(ELEMENTS, d.el)) refaire(d, 'el', 'terre'); if (d.talent !== undefined && !a(TALENTS, d.talent)) refaire(d, 'talent', 'aucun'); };
  s.heros.forEach((h) => nettoyer(h.def));
  for (const id in s.objets) { const o = s.objets[id]; if (!entiere(o)) { delete s.objets[id]; n++; } else { if (o.id !== +id) refaire(o, 'id', +id); if (!nombre(o.plus)) refaire(o, 'plus', 0); if (o.retrempes !== undefined && !nombre(o.retrempes)) refaire(o, 'retrempes', 0); } }
  const suivant = Math.max(0, ...Object.keys(s.objets).map(Number)) + 1; if (s.nid < suivant) refaire(s, 'nid', suivant);
  s.heros.forEach((h) => {
    ['gear', 'alloc'].forEach((k) => { if (!objet(h[k])) refaire(h, k, {}); }); [['niv', 1], ['xp', 0], ['pts', 0]].forEach(([k, v]) => { if (!nombre(h[k])) refaire(h, k, v); });
    for (const st in h.alloc) if (!a(POINT, st) || !nombre(h.alloc[st])) { delete h.alloc[st]; n++; }
    for (const slot in h.gear) if (!a(SLOTS, slot) || !s.objets[h.gear[slot]]) { delete h.gear[slot]; n++; }
  });
  const la = (h) => Number.isInteger(h) && !!s.heros[h];
  s.exp.filter(objet).forEach((e) => ['m', 'chance', 'butin'].forEach((k) => { if (e[k] === undefined) refaire(e, k, 0); }));
  garder('file', (f) => piece(f) && nombre(f.besoin) && nombre(f.fait)); garder('equipe', la);
  garder('exp', (e) => objet(e) && !!DONJONS[e.d] && nombre(e.debut) && nombre(e.fin) && Array.isArray(e.equipe) && e.equipe.every(la) && nombre(e.m) && nombre(e.chance) && nombre(e.butin));
  s.recrues.liste.filter((c) => objet(c) && objet(c.def)).forEach((c) => nettoyer(c.def));
  { const l = s.recrues.liste.filter((c) => objet(c) && objet(c.def) && a(CLASSES, c.def.classe) && a(TALENTS, c.def.talent) && nombre(c.niv)); if (l.length !== s.recrues.liste.length) refaire(s.recrues, 'liste', l); }
  for (const k of TYPES_VENDUS) for (const set in s.boutique.armes[k]) { const x = s.boutique.armes[k][set]; if (x && !(objet(x) && jets(x.jets) && QUALITES[x.q])) { delete s.boutique.armes[k][set]; n++; } }
  const cout = (c) => objet(c) && Object.entries(c).every(([k, v]) => (['or', 'essence', ...MK].includes(k) || MATS.some((_, i) => k === 'mat' + i)) && nombre(v) && v > 0);
  if (s.rachat) { const r = s.rachat; if (!objet(r) || !Array.isArray(r.objets) || !r.objets.every((o) => entiere(o) && nombre(o.plus) && nombre(o.id)) || !cout(r.mats) || !cout(r.gain) || !Object.keys(r.gain).length) refaire(s, 'rachat', null); }
  if (!DONJONS[s.ouvert - 1]) refaire(s, 'ouvert', Math.max(1, Math.min(DONJONS.length, Math.floor(s.ouvert)))); if (!DONJONS[s.sel]) refaire(s, 'sel', 0);
  return n;
}
/* Lit une partie enregistrée. Lève une erreur si elle est illisible, plus récente que le jeu, ou sans aventuriers. */
function lirePartie(texte) {
  const s = JSON.parse(texte);
  if (!s || !(s.v >= 2 && s.v <= 4) || !Array.isArray(s.heros) || !s.heros.length) throw new Error('partie illisible');
  if (!Number.isFinite(s.t)) s.t = Date.now();
  migrer(s); if (!s.heros.every((h) => h && h.def && Object.hasOwn(CLASSES, h.def.classe))) throw new Error('partie illisible');
  return { s, repare: reparer(s) };
}

/* ---------- Statistiques et force d'une équipe ---------- */
function bonusSet(gear) {
  const n = {}, b = {};
  Object.values(gear).forEach((o) => { n[o.set] = (n[o.set] || 0) + 1; });
  for (const set in n) if (n[set] > 1) for (const st in SETS[set].s) b[st] = (b[st] || 0) + SETS[set].s[st] * BONUS_SET * (n[set] - 1);
  return { n, b };
}
function statsHeros(h, gear = Object.fromEntries(Object.entries(S.heros[h].gear).map(([s, id]) => [s, S.objets[id]]))) {
  const H = S.heros[h], t = { vie: 40 + 6 * H.niv, precision: 5, critique: 5, butin: 0 };
  for (const st in STATS) t[st] = (t[st] || 0) + (H.alloc[st] || 0) * (POINT[st] || 0);
  Object.values(gear).forEach((o) => { for (const st in o.jets) t[st] += valeurLigne(o, st); });
  const { b } = bonusSet(gear); for (const st in b) t[st] += b[st];
  CLASSES[H.def.classe].fx(t); const tal = TALENTS[H.def.talent]; if (tal && tal.fx) tal.fx(t);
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

const facteur = (d, e, boss) => ((boss ? DONJONS[d].faibleBoss : DONJONS[d].faible) === e ? 1.5 : DONJONS[d].resiste === e ? 0.5 : 1);
/* Le héros attaque avec son élément le plus efficace, choisi à part contre les monstres et contre le boss. */
function meilleurElement(h, st, d, boss) {
  let best = { v: 0, e: null };
  for (const e in ELEMENTS) { const v = (4 + S.heros[h].niv + st[e]) * (S.heros[h].def.el === e ? AFFINITE : 1) * (1 + st.critique / 100) * facteur(d, e, boss); if (v > best.v) best = { v, e }; }
  return best;
}
function degats(h, st, d) {
  const a = meilleurElement(h, st, d, false), b = meilleurElement(h, st, d, true);
  const { classe, talent } = S.heros[h].def, k = (1 + bonusCodex(d, 'degats')) * (CLASSES[classe].degats || 1) * ((TALENTS[talent] || {}).degats || 1); a.v *= k; b.v *= k;
  return { v: a.v * (1 - PART_BOSS) + b.v * PART_BOSS, mob: a, boss: b };
}
const seuilsDe = (d, m) => Object.fromEntries(Object.entries(DONJONS[d].seuils).map(([k, v]) => [k, Math.round(Math.min(k[0] === 'r' ? 70 : k === 'critique' ? 90 : 1e9, v * (1 + 0.12 * m)))]));
function force(equipe, d, m = 0, remplace = {}) {
  if (!equipe.length) return { r: 0, brute: 0, chance: 0, dur: DONJONS[d].dur, seuils: [], butin: 0, detail: [] };
  const st = equipe.map((h) => remplace[h] || statsHeros(h)), D = DONJONS[d], F = FORCE[d] || { pv: 1, att: 1 }, k = 1.7 ** m;
  const soin = 1 + equipe.reduce((a, h) => a + (CLASSES[S.heros[h].def.classe].equipe || 0), 0);
  const detail = equipe.map((h, i) => ({ h, st: st[i], ...degats(h, st[i], d), pv: soin * st[i].vie / (1 - st[i][RES[D.att]] / 100) }));
  let r = Math.sqrt((detail.reduce((a, x) => a + x.v, 0) / (F.pv * k)) * (detail.reduce((a, x) => a + x.pv, 0) / (F.att * k)));
  const brute = r, moy = (s) => st.reduce((a, x) => a + x[s], 0) / st.length;
  /* Un seuil manqué écrase la force de l'équipe : ces statistiques sont indispensables. */
  const seuils = Object.entries(seuilsDe(d, m)).map(([s, v]) => { const a = moy(s), ok = Math.round(a) >= v; if (!ok) r *= Math.max(0, a / v) ** 1.5; return { s, v, a: Math.round(a), ok }; });
  return { r, brute, chance: Math.max(0, Math.min(1, (r - 0.65) / 0.4)), dur: Math.round(D.dur * Math.max(0.6, Math.min(1, 1.05 / Math.max(0.01, r)))), seuils, butin: moy('butin'), detail };
}

/* Ce qui freine le plus une équipe : la statistique indispensable la plus loin du compte, sinon les dégâts ou l'encaisse. null si tout va bien. */
function diagnostic(f, d) {
  const s = f.seuils.filter((x) => !x.ok).sort((a, b) => a.a / a.v - b.a / b.v)[0];
  if (s) return { quoi: 'seuil', s: s.s, a: s.a, v: s.v, manque: s.v - s.a };
  if (!f.detail.length || f.chance >= 1) return null;
  return { quoi: f.detail.reduce((a, x) => a + x.v, 0) / FORCE[d].pv < f.detail.reduce((a, x) => a + x.pv, 0) / FORCE[d].att ? 'degats' : 'encaisse' };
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
    f0: force(eq, d, m), f1: force(eq, d, m, { [h]: b }) };
}

/* ---------- Équipement rapide ---------- */
/* Note une tenue pour un donjon : la force, réduite en douceur par chaque statistique indispensable qui manque. */
function noteTenue(equipe, d, m, h, gear) {
  const f = force(equipe, d, m, { [h]: statsHeros(h, gear) });
  return f.seuils.reduce((n, s) => n * (0.15 + 0.85 * Math.min(1, s.a / s.v)) ** 1.5, f.brute) + f.r * 1e-6;
}
/* Cherche la meilleure tenue avec le stock et ce que le héros porte déjà, bonus de panoplie compris. Renvoie true si elle change. */
function equiperVite(h, d, m = 0) {
  const eq = S.equipe.includes(h) ? S.equipe : [h], H = S.heros[h], porte = Object.fromEntries(Object.entries(H.gear).map(([s, id]) => [s, S.objets[id]])), choix = {};
  Object.keys(SLOTS).forEach((s) => { choix[s] = libres(s).filter((o) => peutPorter(h, o)); if (porte[s]) choix[s].push(porte[s]); });
  const note = (g) => noteTenue(eq, d, m, h, g), departs = [porte, {}];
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
  const avant = JSON.stringify(H.gear); H.gear = Object.fromEntries(Object.keys(SLOTS).filter((s) => mieux.g[s]).map((s) => [s, mieux.g[s].id]));
  return JSON.stringify(H.gear) !== avant;
}

/* ---------- Expéditions ---------- */
const xpPour = (n) => Math.round(9 * n ** 1.9);
const coutReset = (h) => ({ or: Math.round(12 * S.heros[h].niv ** 1.6) });
const enRoute = (h) => S.exp.some((e) => e.equipe.includes(h));
const expMax = () => 1 + am('cartes');
/* Un héros trop fort pour un donjon n'y apprend presque plus rien. */
const freinXp = (h, d, m) => Math.max(0.05, Math.min(1, 1 - (S.heros[h].niv - DONJONS[d].niv - 4 - 3 * m) * 0.12));
function partir(d, m, equipe, boucle, t) { const f = force(equipe, d, m); S.exp.push({ d, m, equipe, boucle, debut: t, fin: t + f.dur, chance: f.chance, butin: f.butin }); }
function gagnerXp(h, x) {
  const H = S.heros[h]; H.xp += x * (1 + ((TALENTS[H.def.talent] || {}).xp || 0));
  while (H.xp >= xpPour(H.niv)) { H.xp -= xpPour(H.niv); H.niv++; H.pts += PTS_NIVEAU; noter(`${def(h).n} passe niveau ${H.niv} : ${PTS_NIVEAU} points à répartir.`); }
}
const chancePlan = (d, butin = 0) => Math.min(1, DONJONS[d].plan * (1 + 0.1 * am('biblio')) * (1 + butin / 100));
const manquants = (set) => SETS[set].slots.filter((s) => !S.plans[set + '-' + s]);
const plansManquants = (d) => manquants(d + 1), petitsManquants = (d) => manquants(GRANDES + d);

/* ---------- Butin ---------- */
const niveauxDe = (g) => Object.keys(AMELIOS).filter((k) => AMELIOS[k].g === g).reduce((a, k) => a + am(k), 0);
const bonusRare = (niv) => (1 + RARE_FORGE * niveauxDe('forge')) * (1 + RARE_GUILDE * niveauxDe('guilde')) * (1 + RARE_NIVEAU * niv);
/* Table complète d'un donjon : chance en % par monstre, de base et avec les bonus de l'équipe. */
function tableButin(d, m = 0, butin = 0, niv = 1) {
  const D = DONJONS[d], k = (1 + 0.6 * m) * (1 + butin / 100) * (1 + bonusCodex(d, 'butin')), base = { ...Object.fromEntries(Object.entries(D.metal).map(([x, n]) => [x, n / D.tues * 100])), ['mat' + d]: D.mat / D.tues * 100 };
  for (const x in EXTRAS[d]) base[x] = (base[x] || 0) + EXTRAS[d][x];
  return Object.entries(base).map(([x, p]) => ({ k: x, base: p, p: p * k * (p < RARE ? bonusRare(niv) : 1) })).sort((a, b) => b.base - a.base);
}
function tirage(n, p) { const sur = Math.floor(p), reste = p - sur; let t = n * sur; for (let i = 0; i < n; i++) if (hasard() < reste) t++; return t; }
const niveauMoyen = (equipe) => (equipe.length ? equipe.reduce((a, h) => a + S.heros[h].niv, 0) / equipe.length : 1);
function resoudre(e, R) {
  const D = DONJONS[e.d], gagne = hasard() < e.chance, k = (gagne ? 1 : 0.2) * (1 + 0.6 * e.m), b = k * (1 + e.butin / 100) * (1 + bonusCodex(e.d, 'butin'));
  const gains = {}; R.retour = { d: e.d, gagne, boucle: e.boucle, gains };
  const gain = (c, n) => { if (n > 0) { ajouter(c, n); R.gains[c] = (R.gains[c] || 0) + n; gains[c] = (gains[c] || 0) + n; } };
  R.nb++; R.change = true; gain('or', Math.floor(D.or * b * (1 + 0.1 * am('comptoir')) + hasard()));
  tableButin(e.d, e.m, e.butin, niveauMoyen(e.equipe)).forEach((x) => gain(x.k, tirage(D.tues, x.p / 100 * (gagne ? 1 : 0.2))));
  tuer(e.d, Math.ceil(D.tues * (gagne ? 1 : 0.4)));
  e.equipe.forEach((h) => gagnerXp(h, D.xp * (gagne ? 1 : 0.4) * (1 + 0.4 * e.m) * (1 + 0.1 * am('terrain')) * freinXp(h, e.d, e.m)));
  if (!gagne) { if (!e.boucle) noter(`${D.n} : l'équipe est repoussée.`); return false; }
  R.victoires++; S.victoires[e.d] = (S.victoires[e.d] || 0) + 1;
  if (S.ouvert === e.d + 1 && S.ouvert < DONJONS.length) { S.ouvert++; noter(`Nouveau donjon : ${DONJONS[e.d + 1].n}.`); }
  if (e.m === S.menace[e.d] && e.m < MENACE_MAX) { S.menace[e.d]++; if (e.m) noter(`${D.n} : menace ${e.m + 1} débloquée.`); }
  const p = chancePlan(e.d, e.butin), manque = plansManquants(e.d);
  if (manque.length && hasard() < p) { const s = manque[Math.floor(hasard() * manque.length)]; S.plans[e.d + 1 + '-' + s] = 1; const t = `${SLOTS[s].n} ${SETS[e.d + 1].n}`; R.plans.push(t); noter(`${maj(D.boss)} laisse tomber un plan : ${t}.`); }
  const petits = petitsManquants(e.d), pp = GRANDES + e.d;
  if (petits.length && hasard() < p * PART_PETITE) { const s = petits[Math.floor(hasard() * petits.length)]; S.plans[pp + '-' + s] = 1; const t = `${SLOTS[s].n} ${SETS[pp].n}`; R.plans.push(t); noter(`Plan trouvé dans ${D.n.replace(/^L/, 'l')} : ${t}.`); }
  if (!S.plansPlus[e.d] && hasard() < p / 3) { S.plansPlus[e.d] = 1; R.plans.push(`renforcement jusqu'à +${plusMax()}`); noter(`${maj(D.boss)} laisse tomber un plan de renforcement : tu peux renforcer jusqu'à +${plusMax()}.`); }
  if (!e.boucle) noter(`${D.n} : victoire.`);
  return true;
}
const rapportVide = () => ({ nb: 0, victoires: 0, gains: {}, faits: [], plans: [], dit: [], retour: null, change: false });
/* Fait passer le temps jusqu'à "t", page ouverte ou fermée. */
function avancer(t) {
  /* L'horloge de l'appareil a reculé : on décale les échéances d'autant, sinon tout resterait bloqué. */
  if (t < S.t) { const recul = S.t - t; S.exp.forEach((e) => { e.debut -= recul; e.fin -= recul; }); S.boutique.fin -= recul; S.recrues.fin -= recul; }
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
  garnirBoutique(t); if (garnirBureau(t)) R.change = true;
  return R;
}
