/* Règles du jeu, sans affichage. S est l'état de la partie. */
let S;
let hasard = Math.random;

const nouveauHeros = () => ({ niv: 1, xp: 0, pts: 0, alloc: {}, gear: {} });
const nouvellePartie = (t = Date.now()) => ({
  v: 3, t, or: 60, metal: { fer: 26, acier: 0, mithril: 0, adamant: 0 }, mats: MATS.map(() => 0), essence: 0,
  am: {}, heros: [nouveauHeros(), nouveauHeros()], objets: {}, nid: 1, file: [], exp: [],
  plans: { '0-arme': 1, '0-heaume': 1, '0-armure': 1, '0-bottes': 1, '0-anneau': 1 }, plansPlus: {},
  ouvert: 1, menace: DONJONS.map(() => 0), victoires: {}, sel: 0, selM: 0, equipe: [0, 1], journal: [], intro: 0,
  boutique: { fin: t + ARRIVAGE, arcs: {} }, rachat: null, codex: DONJONS.map(() => 0),
});
const am = (k) => S.am[k] || 0;
const noter = (t) => { S.journal.unshift(t); S.journal.length = Math.min(S.journal.length, 8); };
const stock = (k) => (k === 'or' ? S.or : k === 'essence' ? S.essence : k.startsWith('mat') ? S.mats[+k.slice(3)] : S.metal[k]);
const ajouter = (k, v) => { if (k === 'or') S.or += v; else if (k === 'essence') S.essence += v; else if (k.startsWith('mat')) S.mats[+k.slice(3)] += v; else S.metal[k] += v; };
const peutPayer = (c) => Object.entries(c).every(([k, v]) => stock(k) >= v);
const payer = (c) => Object.entries(c).forEach(([k, v]) => ajouter(k, -v));
const maj = (t) => t[0].toUpperCase() + t.slice(1);
const nomRes = (k) => (k.startsWith('mat') ? MATS[+k.slice(3)] : k);

/* ---------- Objets ---------- */
/* Valeur maximale d'une ligne de statistique, avant renforcement. */
const budget = (set, slot, st) => SETS[set].s[st] * SLOTS[slot].p[famille(st)];
const lignes = (set, slot) => Object.keys(SETS[set].s).filter((st) => budget(set, slot, st) >= 1);
const valeurLigne = (o, st, jet = o.jets[st]) => Math.max(1, Math.round(budget(o.set, o.slot, st) * (0.6 + 0.4 * jet) * (1 + PLUS_EFFET * o.plus)));
const statsObjet = (o) => Object.fromEntries(Object.keys(o.jets).map((st) => [st, valeurLigne(o, st)]));
const jetMoyen = (o) => { const v = Object.values(o.jets); return v.reduce((a, b) => a + b, 0) / v.length; };
const nomPiece = (slot, type) => (slot === 'arme' && type ? ARMES_TYPES[type].n : SLOTS[slot].n);
const nomObjet = (o) => `${nomPiece(o.slot, o.type)} ${SETS[o.set].n}${o.plus ? ' +' + o.plus : ''}`;
const plusMax = () => PLUS_BASE + Object.keys(S.plansPlus).length;
const coutForge = (set, slot) => ({ [SETS[set].metal]: SLOTS[slot].metal, ...(SETS[set].mat === null ? {} : { ['mat' + SETS[set].mat]: SLOTS[slot].mat }) });
const coutPlus = (o) => {
  const m = SETS[o.set].metal, n = o.plus + 1;
  return { or: Math.round(METAUX[m].or * 2 * n ** 1.6), [m]: Math.ceil(SLOTS[o.slot].metal * 0.35 * n), ...(SETS[o.set].mat === null ? {} : { ['mat' + SETS[o.set].mat]: Math.ceil(SLOTS[o.slot].mat * 0.25 * n) }) };
};
const coutRetrempe = (o) => ({ essence: Math.ceil((2 + o.set) * 1.35 ** (o.retrempes || 0)) });
const tempsForge = (set, slot) => METAUX[SETS[set].metal].t * (SLOTS[slot].metal / 5) * 0.88 ** am('enclume');
const forgeable = (set, slot) => !!S.plans[set + '-' + slot] && MK.indexOf(SETS[set].metal) <= am('foyer');
const gainFonte = (o) => ({ essence: 1 + o.set + o.plus, [SETS[o.set].metal]: Math.floor(SLOTS[o.slot].metal * (0.4 + 0.15 * o.plus * (o.plus + 1) / 2)) });

const peutPorter = (h, o) => o.slot !== 'arme' || HEROS[h].arme === o.type;

/* ---------- Qualité ---------- */
const maitrise = (set) => MAITRISE.outils * am('outils') + MAITRISE.enclume * am('enclume') + MAITRISE.foyer * Math.max(0, am('foyer') - MK.indexOf(SETS[set].metal));
function chancesQualite(m) { const p = QUALITES.map((q, i) => q.poids * (1 + m / 100) ** i), t = p.reduce((a, b) => a + b, 0); return p.map((x) => x / t); }
function tirerQualite(m) { let r = hasard(); const c = chancesQualite(m); for (let i = 0; i < c.length; i++) { r -= c[i]; if (r < 0) return i; } return c.length - 1; }
const tirerJet = (q) => { const [a, b] = QUALITES[q].jets; return a + (b - a) * hasard(); };
const tirerJets = (set, slot, q) => Object.fromEntries(lignes(set, slot).map((st) => [st, tirerJet(q)]));
const qualiteDepuis = (jets) => { const v = Object.values(jets), m = v.reduce((a, b) => a + b, 0) / v.length; return m >= 0.93 ? 4 : m >= 0.76 ? 3 : m >= 0.52 ? 2 : m >= 0.27 ? 1 : 0; };
function retremper(o, st) { const c = coutRetrempe(o); if (!peutPayer(c)) return false; payer(c); o.retrempes = (o.retrempes || 0) + 1; o.jets[st] = tirerJet(o.q); return true; }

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
  noter(`${nomObjet(o)}, qualité ${QUALITES[q].n}${h >= 0 ? `, ${HEROS[h].n} s'en équipe` : ', au stock'}.`);
  R.faits.push(`${nomObjet(o)} (${QUALITES[q].n})`); R.change = true;
  return o;
}
const porteur = (id) => S.heros.findIndex((h) => Object.values(h.gear).includes(id));
const libres = (slot) => Object.values(S.objets).filter((o) => (!slot || o.slot === slot) && porteur(o.id) < 0);

/* ---------- Boutique et revente ---------- */
const enVente = (k) => (k.startsWith('mat') ? +k.slice(3) < S.ouvert : k === 'fer' || DONJONS.some((d, i) => i < S.ouvert && d.metal[k]));
const prixVente = (k) => Math.max(1, Math.floor(PRIX[k] * REVENTE));
const prixObjet = (o) => Math.max(1, Math.round(PRIX_ARC[o.set] * REVENTE_OBJET * (0.5 + jetMoyen(o)) * (1 + 0.25 * o.plus)));
function acheter(k, n) { const c = PRIX[k] * n; if (!(n > 0) || !enVente(k) || S.or < c) return false; S.or -= c; ajouter(k, n); return true; }
function vendre(k, n) { n = Math.min(n, stock(k)); if (!(n > 0)) return 0; ajouter(k, -n); S.or += n * prixVente(k); return n * prixVente(k); }
function vendreObjet(id) {
  const o = S.objets[id]; if (!o || porteur(o.id) >= 0) return false;
  const prix = prixObjet(o); S.or += prix; delete S.objets[id]; S.rachat = { o, prix }; return true;
}
function racheter() { const r = S.rachat; if (!r || S.or < r.prix) return false; S.or -= r.prix; S.objets[r.o.id] = r.o; S.rachat = null; return true; }
/* Le marchand propose un arc par panoplie dont le donjon a été vaincu. Ses jets sont visibles avant l'achat. */
const arcDebloque = (set) => set === 0 || !!S.victoires[set - 1];
function garnirBoutique(t) {
  if (t >= S.boutique.fin) S.boutique = { fin: t + ARRIVAGE, arcs: {} };
  SETS.forEach((_, set) => { if (arcDebloque(set) && S.boutique.arcs[set] === undefined) { const q = tirerQualite(MAITRISE_MARCHAND); S.boutique.arcs[set] = { q, jets: tirerJets(set, 'arme', q) }; } });
}
function acheterArc(set) {
  const a = S.boutique.arcs[set]; if (!a || S.or < PRIX_ARC[set]) return null;
  S.or -= PRIX_ARC[set]; S.boutique.arcs[set] = null; const o = { set, slot: 'arme', type: 'arc', plus: 0, ...a }, h = ranger(o);
  noter(`${nomObjet(o)} acheté${h >= 0 ? `, ${HEROS[h].n} s'en équipe` : ', au stock'}.`); return o;
}
/* Parties commencées avant les classes : chaque arme portée devient celle de la classe de son porteur. */
function migrer(s) {
  if (s.v === 2) {
    /* Le givre est devenu l'eau, et la foudre l'agilité. */
    const noms = { givre: 'eau', foudre: 'agilite', rGivre: 'rEau', rFoudre: 'rAgilite' };
    const renommer = (x) => Object.fromEntries(Object.entries(x || {}).map(([k, v]) => [noms[k] || k, v]));
    Object.values(s.objets).forEach((o) => { o.jets = renommer(o.jets); o.q = qualiteDepuis(o.jets); }); s.heros.forEach((h) => { h.alloc = renommer(h.alloc); });
    Object.values(s.objets).forEach((o) => { if (o.slot === 'arme' && !o.type) { const h = s.heros.findIndex((x) => x.gear.arme === o.id); o.type = h >= 0 ? HEROS[h].arme : 'epee'; } });
    s.file.forEach((f) => { if (f.slot === 'arme' && !f.type) f.type = 'epee'; });
    s.boutique = { fin: s.t + ARRIVAGE, arcs: {} }; s.rachat = null; s.codex = DONJONS.map((d, i) => ((s.victoires || {})[i] || 0) * d.tues); s.v = 3;
  }
  return s;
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
  CLASSES[HEROS[h].classe].fx(t);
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
  for (const e in ELEMENTS) { const v = (4 + S.heros[h].niv + st[e]) * (HEROS[h].el === e ? AFFINITE : 1) * (1 + st.critique / 100) * facteur(d, e, boss); if (v > best.v) best = { v, e }; }
  return best;
}
function degats(h, st, d) {
  const a = meilleurElement(h, st, d, false), b = meilleurElement(h, st, d, true);
  const k = 1 + bonusCodex(d, 'degats'); a.v *= k; b.v *= k;
  return { v: a.v * (1 - PART_BOSS) + b.v * PART_BOSS, mob: a, boss: b };
}
const seuilsDe = (d, m) => Object.fromEntries(Object.entries(DONJONS[d].seuils).map(([k, v]) => [k, Math.round(Math.min(k[0] === 'r' ? 70 : k === 'critique' ? 90 : 1e9, v * (1 + 0.12 * m)))]));
function force(equipe, d, m = 0, remplace = {}) {
  if (!equipe.length) return { r: 0, brute: 0, chance: 0, dur: DONJONS[d].dur, seuils: [], butin: 0, detail: [] };
  const st = equipe.map((h) => remplace[h] || statsHeros(h)), D = DONJONS[d], F = FORCE[d] || { pv: 1, att: 1 }, k = 1.7 ** m;
  const detail = equipe.map((h, i) => ({ h, st: st[i], ...degats(h, st[i], d), pv: st[i].vie / (1 - st[i][RES[D.att]] / 100) }));
  let r = Math.sqrt((detail.reduce((a, x) => a + x.v, 0) / (F.pv * k)) * (detail.reduce((a, x) => a + x.pv, 0) / (F.att * k)));
  const brute = r, moy = (s) => st.reduce((a, x) => a + x[s], 0) / st.length;
  /* Un seuil manqué écrase la force de l'équipe : ces statistiques sont indispensables. */
  const seuils = Object.entries(seuilsDe(d, m)).map(([s, v]) => { const a = moy(s), ok = Math.round(a) >= v; if (!ok) r *= Math.max(0, a / v) ** 1.5; return { s, v, a: Math.round(a), ok }; });
  return { r, brute, chance: Math.max(0, Math.min(1, (r - 0.65) / 0.4)), dur: Math.round(D.dur * Math.max(0.6, Math.min(1, 1.05 / Math.max(0.01, r)))), seuils, butin: moy('butin'), detail };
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
  const H = S.heros[h]; H.xp += x;
  while (H.xp >= xpPour(H.niv)) { H.xp -= xpPour(H.niv); H.niv++; H.pts += PTS_NIVEAU; noter(`${HEROS[h].n} passe niveau ${H.niv} : ${PTS_NIVEAU} points à répartir.`); }
}
const chancePlan = (d, butin = 0) => Math.min(1, DONJONS[d].plan * (1 + 0.1 * am('biblio')) * (1 + butin / 100));
const plansManquants = (d) => Object.keys(SLOTS).filter((s) => !S.plans[d + 1 + '-' + s]);
function resoudre(e, R) {
  const D = DONJONS[e.d], gagne = hasard() < e.chance, k = (gagne ? 1 : 0.2) * (1 + 0.6 * e.m), b = k * (1 + e.butin / 100) * (1 + bonusCodex(e.d, 'butin'));
  const gain = (c, v) => { const n = Math.floor(v + hasard()); if (n > 0) { ajouter(c, n); R.gains[c] = (R.gains[c] || 0) + n; } };
  R.nb++; R.change = true; gain('or', D.or * b * (1 + 0.1 * am('comptoir')));
  tuer(e.d, Math.ceil(D.tues * (gagne ? 1 : 0.4)));
  for (const m in D.metal) gain(m, D.metal[m] * b);
  gain('mat' + e.d, D.mat * b);
  e.equipe.forEach((h) => gagnerXp(h, D.xp * (gagne ? 1 : 0.4) * (1 + 0.4 * e.m) * (1 + 0.1 * am('terrain')) * freinXp(h, e.d, e.m)));
  if (!gagne) { if (!e.boucle) noter(`${D.n} : l'équipe est repoussée.`); return false; }
  R.victoires++; S.victoires[e.d] = (S.victoires[e.d] || 0) + 1;
  if (S.ouvert === e.d + 1 && S.ouvert < DONJONS.length) { S.ouvert++; noter(`Nouveau donjon : ${DONJONS[e.d + 1].n}.`); }
  if (e.m === S.menace[e.d] && e.m < MENACE_MAX) { S.menace[e.d]++; if (e.m) noter(`${D.n} : menace ${e.m + 1} débloquée.`); }
  const p = chancePlan(e.d, e.butin), manque = plansManquants(e.d);
  if (manque.length && hasard() < p) { const s = manque[Math.floor(hasard() * manque.length)]; S.plans[e.d + 1 + '-' + s] = 1; const t = `${SLOTS[s].n} ${SETS[e.d + 1].n}`; R.plans.push(t); noter(`${maj(D.boss)} laisse tomber un plan : ${t}.`); }
  if (!S.plansPlus[e.d] && hasard() < p / 3) { S.plansPlus[e.d] = 1; R.plans.push(`amélioration jusqu'à +${plusMax()}`); noter(`${maj(D.boss)} laisse tomber un plan d'amélioration : tu peux renforcer jusqu'à +${plusMax()}.`); }
  if (!e.boucle) noter(`${D.n} : victoire.`);
  return true;
}
const rapportVide = () => ({ nb: 0, victoires: 0, gains: {}, faits: [], plans: [], change: false });
/* Fait passer le temps jusqu'à "t", page ouverte ou fermée. */
function avancer(t) {
  const R = rapportVide(), depuis = S.t; let dt = Math.max(0, t - S.t); S.t = t;
  while (dt > 0 && S.file.length) { const f = S.file[0], reste = f.besoin - f.fait; if (dt < reste) { f.fait += dt; break; } dt -= Math.max(0, reste); S.file.shift(); finirForge(f, R); }
  for (let garde = 0; garde < 20000; garde++) {
    const e = S.exp.filter((x) => x.fin <= t).sort((a, b) => a.fin - b.fin)[0]; if (!e) break;
    S.exp.splice(S.exp.indexOf(e), 1); resoudre(e, R);
    if (e.boucle && e.fin < depuis + ENCHAINE_MAX) partir(e.d, e.m, e.equipe, true, e.fin);
    else { if (e.boucle) noter(`${DONJONS[e.d].n} : l'équipe se repose après ${ENCHAINE_MAX / HEURE} h sans nouvelles de toi.`); if (!S.equipe.some((h) => !enRoute(h))) S.equipe = [...e.equipe]; }
  }
  if (t >= S.boutique.fin) R.change = true;
  garnirBoutique(t);
  return R;
}
