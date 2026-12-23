/* Les grands décors animés en haut de l'écran : un par lieu, et le combat dans Donjons. Rien ici ne change la partie. */
const calme = matchMedia('(prefers-reduced-motion:reduce)');
const bruit = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return v - Math.floor(v); };
function rect(x, c, a, b, l, h) { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.round(l), Math.round(h)); }

/* ---------- Taille ---------- */
/* La hauteur est fixe en pixels du dessin, la largeur suit l'écran : les pixels restent carrés à toutes les tailles. */
const HAUTEURS = { forge: 64, donjons: 64 }, HAUTEUR = 56;
let largeurScene = 0;
const mesurerScene = () => { largeurScene = $('top').clientWidth; };
function cadrerScene() {
  if (!largeurScene) mesurerScene(); const cv = $('scene'), w = largeurScene, combat = onglet === 'donjons', H = HAUTEURS[onglet] || HAUTEUR;
  const e = innerHeight < 480 ? (combat ? 2 : 1.5) : w < 700 ? Math.max(1.5, Math.floor(w / (combat ? 150 : 180) * 2) / 2) : combat || w > 1400 ? 4 : 3, L = Math.ceil(w / e);
  if (cv.width !== L || cv.height !== H) { cv.width = L; cv.height = H; } if (cv.style.width !== L * e + 'px') { cv.style.width = L * e + 'px'; cv.style.height = H * e + 'px'; }
  return cv;
}

/* ---------- Morceaux de décor ---------- */
/* Le fond d'un lieu ne change pas : on le peint une fois par largeur. */
const fonds = {};
function fond(x, nom, L, H, peindreFond) {
  const cle = `${nom}-${L}`; if (!fonds[cle]) { const cv = document.createElement('canvas'); cv.width = L; cv.height = H; peindreFond(cv.getContext('2d')); fonds[cle] = cv; }
  x.drawImage(fonds[cle], 0, 0);
}
const murPierre = (x, L, h, c, clair, sombre) => { rect(x, c, 0, 0, L, h); for (let j = 0; j * 7 < h; j++) for (let i = -1; i < L / 16; i++) { const r = bruit(i, j); if (r > 0.45) rect(x, r > 0.75 ? clair : sombre, i * 16 + (j % 2) * 8, j * 7, 15, 6); } };
const murBois = (x, L, h, c, clair, sombre) => { rect(x, c, 0, 0, L, h); for (let i = 0; i < L / 12; i++) { rect(x, sombre, i * 12, 0, 1, h); rect(x, clair, i * 12 + 1, 0, 1, h); if (bruit(i, 3) > 0.5) rect(x, sombre, i * 12 + 5, bruit(i, 4) * h, 3, 2); } };
const plancher = (x, L, y, H, c, clair, sombre) => { rect(x, c, 0, y, L, H - y); for (let i = 0; i < L / 26; i++) rect(x, sombre, i * 26 + 6, y, 1, H - y); rect(x, clair, 0, y, L, 1); };
const poutre = (x, L) => { rect(x, '#4a2f20', 0, 0, L, 4); rect(x, '#6b4226', 0, 1, L, 1); };
const ombre = (x, a, y, l) => { x.globalAlpha = 0.35; rect(x, '#0a0608', a + 2, y, l - 4, 2); rect(x, '#0a0608', a, y + 1, l, 1); x.globalAlpha = 1; };
const flamme = (x, a, y, k) => { const v = k % 2; rect(x, '#ff7b2e', a, y - 3 - v, 3, 4 + v); rect(x, '#ffd95a', a + 1, y - 1 - v, 1, 2 + v); };
const lueur = (x, a, y, r, c = '#ff9a4d') => { x.globalAlpha = 0.07; for (const n of [1, 0.72, 0.45]) for (let j = -r * n; j < r * n; j += 2) { const l = Math.sqrt(Math.max(0, (r * n) ** 2 - j * j)); rect(x, c, a - l, y + j, 2 * l, 2); } x.globalAlpha = 1; };
/* Un sprite posé sur une ligne, les pieds en bas. */
const debout = (x, cv, a, y) => x.drawImage(cv, Math.round(a), Math.round(y - cv.height));
const souffle = (t, i) => (!calme.matches && Math.floor(t / 420 + i * 1.7) % 4 === 0 ? 1 : 0);
const presents = () => S.heros.map((_, h) => h).filter((h) => !enRoute(h));
function rangee(x, l, a, larg, y, t) { const ecart = Math.min(22, (larg - 22) / Math.max(1, l.length - 1)); l.forEach((h, i) => { const X = a + i * ecart; ombre(x, X + 1, y - 1, 15); debout(x, portrait(h), X, y - souffle(t, h)); }); }
function banniere(x, a, l, h, c = '#c2432a') { rect(x, c, a, 5, l, h); rect(x, '#ffd95a', a, 5, l, 2); const m = l >> 1; rect(x, '#ffd95a', a + m - 3, 10, 6, 3); rect(x, '#ffd95a', a + m - 1, 13, 2, 6); }

/* ---------- Les lieux ---------- */
const LIEUX = {
  forge(x, L, H, t) {
    const k = calme.matches ? 0 : Math.floor(t / 130), actif = S.file.length > 0, F = Math.max(118, Math.round(L * 0.5));
    fond(x, 'forge', L, H, (f) => {
      murPierre(f, L, 50, '#1d5257', '#246166', '#194a4f'); poutre(f, L); for (let a = 70; a < L; a += 136) { rect(f, '#4a2f20', a, 4, 5, 46); rect(f, '#6b4226', a, 4, 2, 46); }
      plancher(f, L, 50, H, '#5b3a26', '#7d5535', '#472a1a');
      /* fenêtre sur le donjon */
      rect(f, '#4a2f20', F, 8, 40, 24); rect(f, '#8fd3e2', F + 2, 10, 36, 20); rect(f, '#fdf6e3', F + 28, 12, 5, 5); rect(f, '#4f8ea6', F + 2, 22, 36, 8);
      for (let i = 0; i < 36; i++) { const h = Math.round(Math.max(8 - Math.abs(i - 8), 15 - Math.abs(i - 20) * 1.1, 9 - Math.abs(i - 32), 3)); rect(f, '#356f7a', F + 2 + i, 30 - h, 1, h); if (h > 11) rect(f, '#fdf6e3', F + 2 + i, 30 - h, 1, h - 11); }
      rect(f, '#4a2f20', F + 19, 10, 2, 20); banniere(f, F + 52, 16, 20);
      [['epee', 78], ['marteau', 87], ['lance', 97]].forEach(([a, p]) => f.drawImage(sprite(ARMES[a], { c: '#c4ccd6', d: '#7f8a9c' }), p, 10));
      /* réserve de charbon et de lingots, quand il y a la place */
      if (L > 250) { rect(f, '#4a2f20', L - 40, 44, 30, 12); rect(f, '#6b4226', L - 40, 44, 30, 2); [0, 1, 2].forEach((i) => f.drawImage(spriteMat([M.charbon, 'fer', 'acier'][i]), L - 39 + i * 9, 34)); }
      /* foyer */
      rect(f, '#565b6b', 16, 4, 16, 16); rect(f, '#747a8c', 16, 4, 4, 16); rect(f, '#565b6b', 6, 20, 38, 32); rect(f, '#8b8f9c', 4, 18, 42, 4); rect(f, '#747a8c', 6, 22, 5, 30); rect(f, '#1c1420', 12, 28, 26, 24); rect(f, '#8b8f9c', 4, 51, 42, 3);
    });
    const haut = actif ? 17 : 7;
    for (let i = 0; i < 24; i++) { const c = 1 - Math.abs(i - 11.5) / 13, h = Math.max(1, haut * c * (0.6 + 0.6 * bruit(i, k))); x.fillStyle = '#d9402f'; x.fillRect(13 + i, 51 - h, 1, h); x.fillStyle = '#ff7b2e'; x.fillRect(13 + i, 51 - h * 0.7, 1, h * 0.7); x.fillStyle = '#ffd95a'; x.fillRect(13 + i, 51 - h * 0.35, 1, h * 0.35); }
    lueur(x, 25, 42, actif ? 58 : 34);
    /* forgeron et enclume */
    const bas = actif && !calme.matches && t % 1300 > 650, X = 66, Y = 50;
    ombre(x, 48, 53, 16); x.drawImage(sprite(FORGERON), 48, 38);
    rect(x, '#1c1420', X - 1, Y - 1, 20, 5); rect(x, '#8b8f9c', X, Y, 18, 3); rect(x, '#c4ccd6', X, Y, 18, 1); rect(x, '#565b6b', X + 5, Y + 3, 8, 3); rect(x, '#565b6b', X + 3, Y + 6, 12, 2);
    if (actif) rect(x, bas ? '#fff3b0' : '#ff7b2e', X + 5, Y - 2, 9, 2);
    if (bas) { rect(x, '#fdf6e3', 60, 46, 5, 3); rect(x, '#6b4226', 64, 45, 9, 2); rect(x, '#1c1420', 71, 41, 7, 8); rect(x, '#8b8f9c', 72, 42, 5, 6); } else { rect(x, '#fdf6e3', 61, 42, 3, 6); rect(x, '#6b4226', 63, 33, 2, 10); rect(x, '#1c1420', 60, 28, 9, 7); rect(x, '#8b8f9c', 61, 29, 7, 5); }
    if (bas && t % 1300 < 900) for (let i = 0; i < 9; i++) { const u = (t % 1300 - 650) / 200 + 0.3, g = Math.floor(t / 1300) % 89; rect(x, i % 2 ? '#ffd95a' : '#ff7b2e', X + 9 + (bruit(i, g) - 0.5) * 30 * u, Y - 3 - bruit(i + 9, g) * 16 * u, 1, 1); }
    rangee(x, presents(), 92, Math.min(L - 96, 200), 60, t);
  },
  /* Les étagères portent les vraies pièces du stock, et les matériaux que l'on possède. */
  stock(x, L, H, t) {
    const n = Math.floor((L - 34) / 20);
    fond(x, 'stock', L, H, (f) => {
      murBois(f, L, 48, '#3a2618', '#452e1d', '#2d1c11'); poutre(f, L); plancher(f, L, 48, H, '#5b3a26', '#7d5535', '#472a1a');
      [22, 41].forEach((y) => { rect(f, '#7d5535', 4, y, n * 20 + 2, 2); rect(f, '#472a1a', 4, y + 2, n * 20 + 2, 1); }); for (let i = 0; i <= n; i += 4) { rect(f, '#6b4226', 4 + i * 20, 4, 2, 44); rect(f, '#472a1a', 6 + i * 20, 4, 1, 44); }
    });
    const pieces = Object.values(S.objets).filter((o) => porteur(o.id) < 0).sort((a, b) => SETS[b.set].rang - SETS[a.set].rang || b.q - a.q).slice(0, n), mats = [...MK, ...MATS.map((_, i) => 'mat' + i)].filter((k) => stock(k)).slice(-n);
    pieces.forEach((o, i) => debout(x, spriteObjet(o.slot, o.set, o.type, estEclatant(o)), 7 + i * 20, 22)); mats.forEach((k, i) => debout(x, spriteMat(k), 9 + i * 20, 41));
    const X = L - 25; rect(x, '#8b8f9c', X + 7, 4, 1, 6); rect(x, '#6b4226', X + 4, 10, 7, 8); flamme(x, X + 6, 15, calme.matches ? 0 : Math.floor(t / 200)); lueur(x, X + 7, 18, 30);
    ombre(x, X, 53, 16); debout(x, sprite(FORGERON), X, 54 - souffle(t, 1));
  },
  boutique(x, L, H, t) {
    const C = Math.round(L * 0.36), l = Math.min(150, L - C - 8), types = TYPES_VENDUS;
    fond(x, 'boutique', L, H, (f) => {
      murBois(f, L, 48, '#33214a', '#3d2957', '#281939'); plancher(f, L, 48, H, '#4a3350', '#6a4c70', '#38243f');
      for (let i = 0; i < L / 10; i++) { rect(f, i % 2 ? '#fdf6e3' : '#b83a6b', i * 10, 0, 10, 8); rect(f, i % 2 ? '#c9c2b8' : '#7c2348', i * 10, 7, 10, 2); rect(f, i % 2 ? '#c9c2b8' : '#7c2348', i * 10 + 2, 9, 6, 1); }
      rect(f, '#6b4226', C, 37, l, 4); rect(f, '#8a5a34', C, 37, l, 1); rect(f, '#4a2f20', C + 2, 41, l - 4, 13); for (let a = C + 6; a < C + l - 8; a += 14) rect(f, '#5b3a26', a, 43, 10, 9);
      const m = [...types.map((k, i) => spriteObjet('arme', 2 + i * 2, k)), ...types.map((k, i) => spriteObjet('arme', 5 + i * 3, k))]; m.slice(0, Math.floor((L - C - l * 0.45) / 18)).forEach((s, i) => f.drawImage(s, C + Math.round(l * 0.45) + i * 18, 12));
      ['fer', 'acier', M.cuir, M.gemme].slice(0, Math.floor((l - 44) / 13)).forEach((k, i) => debout(f, spriteMat(k), C + 42 + i * 13, 38));
    });
    const m = heros(MARCHAND), X = C + 14; x.drawImage(m, 0, 0, m.width, 14, X, 23 - souffle(t, 2), m.width, 14);
    const k = calme.matches ? 0 : Math.floor(t / 200); rect(x, '#ffd95a', C + 5, 34, 5, 3); rect(x, '#f2a13a', C + 5, 36, 5, 1); if (k % 12 === 0) rect(x, '#fdf6e3', C + 6, 33, 1, 1);
    rect(x, '#8b8f9c', C - 14, 9, 1, 5); rect(x, '#6b4226', C - 17, 14, 7, 8); flamme(x, C - 15, 19, k); lueur(x, C - 13, 22, 38);
    rangee(x, presents().slice(0, 3), 6, C - 10, 54, t);
  },
  /* La cour d'entraînement : l'aventurier affiché est sous la lumière. */
  heros(x, L, H, t) {
    fond(x, 'heros', L, H, (f) => {
      [['#17233f', 0], ['#213359', 12], ['#34487a', 22], ['#5a5f96', 30], ['#a3708e', 37]].forEach(([c, y]) => rect(f, c, 0, y, L, 48 - y)); for (let i = 0; i < L / 9; i++) rect(f, '#dfe6ff', bruit(i, 1) * L, bruit(i, 2) * 20, 1, 1);
      for (let i = 0; i < L; i++) { const h = Math.round(9 + 5 * Math.sin(i / 19) + 3 * Math.sin(i / 7)); rect(f, '#26304f', i, 46 - h, 1, h); }
      for (let i = 0; i < L / 8; i++) { rect(f, '#4a2f20', i * 8, 33, 6, 13); rect(f, '#6b4226', i * 8 + 1, 32, 4, 13); } rect(f, '#8a5a34', 0, 37, L, 2);
      rect(f, '#4b5240', 0, 46, L, H - 46); rect(f, '#69734f', 0, 46, L, 1); for (let i = 0; i < L / 7; i++) rect(f, '#3c4234', bruit(i, 5) * L, 48 + bruit(i, 6) * 7, 3, 1);
      const m = L - 19; rect(f, '#6b4226', m + 5, 28, 3, 24); rect(f, '#e8c55a', m, 29, 13, 13); rect(f, '#c79a3e', m, 38, 13, 4); rect(f, '#e8c55a', m + 3, 20, 7, 8); rect(f, '#c2432a', m + 4, 33, 5, 5); rect(f, '#fdf6e3', m + 6, 35, 1, 1);
    });
    const n = S.heros.length, place = L - 40, ecart = Math.min(28, (place - 22) / Math.max(1, n - 1)), a = Math.round((place - ecart * (n - 1) - 22) / 2) + 6;
    S.heros.forEach((_, i) => {
      const X = a + i * ecart, la = i === fiche, loin = enRoute(i); if (la) { x.globalAlpha = 0.16; for (let j = 0; j < 52; j += 2) rect(x, '#ffe98a', X + 8 - 5 - j * 0.14, j, 10 + j * 0.28, 2); x.globalAlpha = 1; rect(x, '#ffd95a', X - 1, 53, 19, 1); }
      ombre(x, X + 1, 52, 15); if (loin) x.globalAlpha = la ? 0.65 : 0.35; debout(x, portrait(i), X, 53 - (la && !calme.matches ? [0, 1, 2, 1][Math.floor(t / 160) % 4] : souffle(t, i))); x.globalAlpha = 1;
    });
  },
  /* La bibliothèque accroche au mur les monstres déjà rencontrés. */
  codex(x, L, H, t) {
    const n = Math.min(S.ouvert, Math.floor((L - 40) / 32)), a = Math.round((L - 36 - n * 32) / 2) + 34;
    fond(x, 'codex', L, H, (f) => {
      rect(f, '#2b1a12', 0, 0, L, 48); const dos = ['#7c2338', '#33508f', '#4f7a4c', '#a35a1c', '#5b3f7a', '#8a6a58', '#24694f'];
      for (let r = 0; r < 3; r++) { for (let i = 0, p = 1; p < L; i++) { const w = 3 + Math.floor(bruit(i, r) * 3), h = 9 + Math.floor(bruit(i, r + 5) * 4), y = 15 + r * 16; rect(f, dos[Math.floor(bruit(i, r + 9) * 7)], p, y - h, w - 1, h); if (h > 10) rect(f, '#e0a02c', p, y - h + 2, w - 1, 1); p += w; } rect(f, '#6b4226', 0, 15 + r * 16, L, 2); rect(f, '#472a1a', 0, 17 + r * 16, L, 1); }
      plancher(f, L, 48, H, '#4a3322', '#6b4a30', '#38251a');
    });
    for (let i = 0; i < n; i++) { const d = S.ouvert - n + i, D = DONJONS[d], X = a + i * 32, m = spriteMonstre(D.mob, { pose: calme.matches ? 0 : Math.floor(t / 700 + i) % 2 }); rect(x, '#1c1420', X - 1, 10, 30, 28); rect(x, '#e0a02c', X, 11, 28, 26); rect(x, DECORS[D.mob][2], X + 2, 13, 24, 22); x.drawImage(m, X + 2 + ((24 - m.width) >> 1), 34 - m.height); }
    rect(x, '#6b4226', 8, 40, 14, 3); rect(x, '#4a2f20', 13, 43, 4, 11); rect(x, '#4a2f20', 10, 53, 10, 1); rect(x, '#fdf6e3', 7, 37, 8, 3); rect(x, '#eadcec', 15, 37, 8, 3); rect(x, '#8a6a58', 15, 37, 1, 3);
    rect(x, '#fdf6e3', 25, 47, 3, 7); flamme(x, 25, 45, calme.matches ? 0 : Math.floor(t / 170)); lueur(x, 26, 44, 34);
  },
  /* La grande salle : la guilde à table, les candidats à la porte. */
  guilde(x, L, H, t) {
    const cand = am('bureau') ? S.recrues.liste.slice(0, 3) : [], P = L - 30, T = P - (cand.length ? 34 : 8), F = Math.round(T / 2) - 9;
    fond(x, 'guilde' + cand.length, L, H, (f) => {
      murPierre(f, L, 48, '#4a2029', '#592832', '#3d1a22'); poutre(f, L); plancher(f, L, 48, H, '#5b3a26', '#7d5535', '#472a1a');
      for (let a = 10; a < T - 10; a += 38) if (Math.abs(a + 6 - F - 9) > 20) banniere(f, a, 12, 19, ['#c2432a', '#33508f', '#4f7a4c', '#7b4a8c'][(a / 38 | 0) % 4]);
      rect(f, '#565b6b', F - 4, 16, 26, 32); rect(f, '#8b8f9c', F - 6, 14, 30, 3); rect(f, '#1c1420', F, 22, 18, 26);
      rect(f, '#4a2f20', P, 14, 24, 34); rect(f, '#1c1420', P + 2, 16, 20, 32); rect(f, '#5b3a26', P + 2, 16, 8, 32); rect(f, '#ffd95a', P + 7, 32, 2, 2);
    });
    const k = calme.matches ? 0 : Math.floor(t / 150); for (let i = 0; i < 14; i++) { const h = 3 + bruit(i, k) * 9 * (1 - Math.abs(i - 6.5) / 9); rect(x, '#ff7b2e', F + 2 + i, 48 - h, 1, h); rect(x, '#ffd95a', F + 2 + i, 48 - h * 0.4, 1, h * 0.4); }
    lueur(x, F + 9, 38, 46); const l = presents(); rangee(x, l, 10, T - 14, 47, t);
    rect(x, '#8a5a34', 4, 44, T - 8, 3); rect(x, '#6b4226', 4, 47, T - 8, 2); for (let a = 10; a < T - 10; a += Math.max(20, (T - 26) >> 1)) rect(x, '#4a2f20', a, 49, 4, 6);
    for (let a = 16; a < T - 14; a += 24) { rect(x, '#e0a02c', a, 40, 3, 4); rect(x, '#fdf6e3', a, 39, 3, 1); rect(x, '#d8842c', a + 9, 42, 5, 2); }
    cand.forEach((c, i) => { const s = heros({ habit: HABITS[c.def.classe], ...c.def, arme: CLASSES[c.def.classe].arme, coiffe: CLASSES[c.def.classe].coiffe }), X = P - 26 + i * 15; ombre(x, X + 1, 53, 15); debout(x, s, X, 54 - souffle(t, i + 3)); });
  },
  donjons(x, L, H, t) { const e = voyageVu(); if (e) dessinerCombat(x, L, H, e, t); else dessinerDepart(x, L, H, t); },
};

/* ---------- Le combat ---------- */
/* La salle où un aventurier tombe : il y reste à terre, puis l'équipe continue sans lui. */
const chute = (e, i) => combatDe(e).salles.findIndex((l) => l[l.length - 1].pv[i] <= 0);
const BLANC = Object.fromEntries(Object.keys(PAL).map((k) => [k, '#fdf6e3']));
const teinteVie = (v) => (v > 0.5 ? '#6fdc8c' : v > 0.25 ? '#ffd95a' : '#ff7b6a');
const jauge = (x, X, Y, l, v) => { rect(x, '#0a0608', X, Y, l + 2, 4); if (v > 0) rect(x, teinteVie(v), X + 1, Y + 1, Math.max(1, l * v), 2); };
const COUP = 480; /* durée d'un coup à l'écran */
/* Où se tiennent les deux camps, selon la largeur. */
const places = (L) => ({ pas: L < 172 ? 18 : 25, g: Math.round(Math.max(5, (L - 172) * 0.3)), d: Math.round(Math.max(4, (L - 172) * 0.3)) });
function eclats(x, a, y, u, g, c) { for (let i = 0; i < 7; i++) { const r = 3 + u * 12 * (0.5 + bruit(i, g)), an = bruit(i + 7, g) * 6.3; rect(x, i % 2 ? '#fdf6e3' : c, a + Math.cos(an) * r, y + Math.sin(an) * r * 0.8, u < 0.5 ? 2 : 1, u < 0.5 ? 2 : 1); } }
function dessinerCombat(x, L, H, e, t) {
  const E = etatCombat(e, t), { salle, u } = E, D = DONJONS[e.d], sol = H - 5, P = places(L), marche = u < 0.25, boss = salle === SALLES - 1, pas = calme.matches ? 0 : Math.floor(t / 150);
  decorDonjon(x, D.mob, L, H, Math.round((salle + Math.min(1, u / 0.25)) * 90), pas);
  /* Ceux qui tiennent debout frappent à tour de rôle, puis les monstres ; un aventurier à zéro reste à terre. */
  const vifs = e.equipe.map((_, i) => i).filter((i) => E.pv[i] > 0), fini = marche || E.monstres <= 0 || !vifs.length, tour = Math.floor(t / COUP) % (vifs.length + 1), z = (t % COUP) / COUP, frappe = !fini && !calme.matches, riposte = frappe && tour === vifs.length, elan = z < 0.3 ? z / 0.3 : Math.max(0, 1 - (z - 0.3) / 0.4);
  const cibleM2 = vifs[Math.floor(t / COUP / (vifs.length + 1)) % vifs.length], touche = z > 0.3 && z < 0.5, X = (i) => P.g + (e.equipe.length - 1 - i) * P.pas;
  const n = boss ? 1 : 2, app = marche ? Math.round((1 - u / 0.25) * 90) : 0, vol = D.mob === 'chauvesouris' && !boss ? 8 : 0, pose = (pas >> 2) % 2, blesse = frappe && !riposte && touche;
  const M = spriteMonstre(D.mob, { boss, retourne: true, pose }), l1 = boss ? M.width : M.width + 30, mx = L - P.d - l1 + app;
  /* Les renforts se tiennent devant leur boss et prennent les coups à sa place. Un boss pas encore découvert ne montre rien. */
  const R = boss && E.renforts > 0 && S.rencontres[e.d] ? spriteMonstre(D.mob, { retourne: true, pose }) : null, front = R ? mx - R.width + 4 : mx;
  for (let i = 0; i < n; i++) {
    if (E.monstres <= 0 || (!boss && i === 1 && E.monstres <= 0.5)) continue;
    const pris = blesse && i === 0 && !R, a = mx + i * 30 - (riposte ? elan * 9 : 0) + (pris ? 2 : 0); ombre(x, a + 2, sol - 1, M.width - 4);
    x.drawImage(pris && z < 0.4 ? spriteMonstre(D.mob, { boss, retourne: true, pose, teinte: BLANC }) : M, Math.round(a), sol - M.height - vol);
  }
  if (R) for (let i = E.renforts > 0.5 ? 1 : 0; i >= 0; i--) { const pris = blesse && i === 0, a = front - i * 13 + (pris ? 2 : 0); ombre(x, a + 2, sol - 1, R.width - 4); debout(x, pris && z < 0.4 ? spriteMonstre(D.mob, { retourne: true, pose, teinte: BLANC }) : R, a, sol - (D.mob === 'chauvesouris' ? 8 : 0)); }
  e.equipe.forEach((h, i) => {
    const s = portrait(h), a = E.pv[i] > 0, moi = frappe && vifs[tour] === i, loin = ['arc', 'baton'].includes(def(h).arme), pris = riposte && touche && cibleM2 === i;
    if (a) {
      const dx = (moi && !loin ? elan * 10 : 0) - (pris ? 3 : 0); ombre(x, X(i) + dx + 1, sol - 1, 15); debout(x, s, X(i) + dx, sol - (marche && (pas + i) % 2 ? 1 : 0)); jauge(x, X(i), sol - 25, 15, E.pv[i]);
      if (moi && loin && z < 0.35) { const c = STATS[def(h).el].c, q = X(i) + 20 + (front - X(i) - 14) * z / 0.35, y = sol - 9; if (def(h).arme === 'arc') { rect(x, '#fdf6e3', q, y, 7, 1); rect(x, c, q + 6, y - 1, 2, 3); } else { rect(x, c, q, y - 2, 5, 5); rect(x, '#fdf6e3', q + 1, y - 1, 3, 3); } }
      if (moi && touche) eclats(x, front + (boss && !R ? 10 : 6), sol - (boss && !R ? 18 : 9) - vol, (z - 0.3) / 0.2, Math.floor(t / COUP) % 97, STATS[def(h).el].c);
      if (pris) eclats(x, X(i) + 9, sol - 9, (z - 0.3) / 0.2, Math.floor(t / COUP) % 97, STATS[D.att].c);
    } else if (E.salle === chute(e, i)) { x.save(); x.globalAlpha = 0.75; x.translate(X(i), sol); x.rotate(-Math.PI / 2); x.drawImage(s, 0, 0); x.restore(); }
  });
}
/* Avant le départ : l'équipe choisie devant le donjon choisi, et le boss qui l'attend. */
function dessinerDepart(x, L, H, t) {
  const D = DONJONS[S.sel], P = places(L), sol = H - 5, pas = calme.matches ? 0 : Math.floor(t / 150), pose = (pas >> 2) % 2; decorDonjon(x, D.mob, L, H, 0, pas);
  const B = spriteMonstre(D.mob, { boss: true, retourne: true, pose }), m = spriteMonstre(D.mob, { retourne: true, pose: 1 - pose }), bx = L - P.d - B.width; ombre(x, bx + 2, sol - 1, B.width - 4); debout(x, B, bx, sol);
  if (L > 180) { ombre(x, bx - m.width - 2, sol - 1, m.width - 4); debout(x, m, bx - m.width - 4, sol - (D.mob === 'chauvesouris' ? 8 : 0)); }
  S.equipe.forEach((h, i) => { const X = P.g + (S.equipe.length - 1 - i) * P.pas; ombre(x, X + 1, sol - 1, 15); debout(x, portrait(h), X, sol - souffle(t, h)); });
}

function dessinerScene(t) { const cv = cadrerScene(), x = cv.getContext('2d'); x.imageSmoothingEnabled = false; LIEUX[onglet](x, cv.width, cv.height, t); }
/* Le combat bouge à trente images par seconde, seulement quand on le regarde. Les autres lieux suivent la boucle du jeu. */
let dernierDessin = 0;
function boucleScene(ts) {
  requestAnimationFrame(boucleScene); if (gele || calme.matches || onglet !== 'donjons' || ts - dernierDessin < 32 || scrollY > $('top').offsetHeight || !voyageVu()) return;
  dernierDessin = ts; dessinerScene(Date.now());
}
addEventListener('resize', () => { mesurerScene(); dessinerScene(Date.now()); });
