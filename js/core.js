/* Règles du jeu, sans affichage. S est l'état de la partie. */
let S;
let hasard = Math.random;

const nouveauHeros = () => ({ niv: 1, xp: 0, pts: 0, alloc: {}, gear: {} });
const nouvellePartie = (t = Date.now()) => ({
  v: 2, t, or: 40, metal: { fer: 26, acier: 0, mithril: 0, adamant: 0 }, mats: MATS.map(() => 0), essence: 0,
  am: {}, heros: [nouveauHeros(), nouveauHeros()], objets: {}, nid: 1, file: [], exp: [],
  plans: { '0-arme': 1, '0-heaume': 1, '0-armure': 1, '0-bottes': 1, '0-anneau': 1 }, plansPlus: {},
  ouvert: 1, menace: DONJONS.map(() => 0), victoires: {}, sel: 0, selM: 0, equipe: [0, 1], journal: [], intro: 0,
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
const nomObjet = (o) => `${SLOTS[o.slot].n} ${SETS[o.set].n}${o.plus ? ' +' + o.plus : ''}`;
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

function lancerForge(set, slot) {
  const c = coutForge(set, slot);
  if (!forgeable(set, slot) || S.file.length >= FILE_MAX || !peutPayer(c)) return false;
  payer(c); S.file.push({ set, slot, besoin: tempsForge(set, slot), fait: 0, q: 0.3 + 0.05 * am('outils') });
  return true;
}
function finirForge(f, R) {
  const jets = {}; const q = Math.min(1, f.q);
  lignes(f.set, f.slot).forEach((st) => { jets[st] = Math.min(1, 0.65 * q + hasard() * 0.35); });
  const o = { id: S.nid++, set: f.set, slot: f.slot, plus: 0, jets }; S.objets[o.id] = o;
  const h = S.heros.findIndex((x) => !x.gear[f.slot]);
  if (h >= 0) S.heros[h].gear[f.slot] = o.id;
  noter(`${nomObjet(o)} : jets à ${Math.round(jetMoyen(o) * 100)} %${h >= 0 ? `, ${HEROS[h].n} s'en équipe` : ', rangé au râtelier'}.`);
  R.faits.push(nomObjet(o)); R.change = true;
  return o;
}
const porteur = (id) => S.heros.findIndex((h) => Object.values(h.gear).includes(id));
const libres = (slot) => Object.values(S.objets).filter((o) => (!slot || o.slot === slot) && porteur(o.id) < 0);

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
  for (const st in t) t[st] = Math.round(t[st]);
  Object.values(RES).forEach((r) => { t[r] = Math.min(75, t[r]); }); t.critique = Math.min(100, t.critique);
  return t;
}
const facteur = (d, e) => (DONJONS[d].faible === e ? 1.5 : DONJONS[d].resiste === e ? 0.5 : 1);
/* Le héros attaque avec son élément le plus efficace contre ce donjon. */
function degats(h, st, d) {
  let best = { v: 0, e: null };
  for (const e in ELEMENTS) { const v = (4 + S.heros[h].niv + st[e]) * (HEROS[h].el === e ? AFFINITE : 1) * (1 + st.critique / 100) * facteur(d, e); if (v > best.v) best = { v, e }; }
  return best;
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
  const D = DONJONS[e.d], gagne = hasard() < e.chance, k = (gagne ? 1 : 0.2) * (1 + 0.6 * e.m), b = k * (1 + e.butin / 100);
  const gain = (c, v) => { const n = Math.floor(v + hasard()); if (n > 0) { ajouter(c, n); R.gains[c] = (R.gains[c] || 0) + n; } };
  R.nb++; R.change = true; gain('or', D.or * b * (1 + 0.1 * am('comptoir')));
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
  return R;
}
