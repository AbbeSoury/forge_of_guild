/* Affichage, clics et boucle de temps. Les règles sont dans core.js. */
const $ = (i) => document.getElementById(i), dlg = $('dlg');
const CLE = 'forge-guilde-v2';
/* vu : dernier texte lu ou écrit ici. S'il a changé, un autre onglet joue la même partie. gele : plus rien ne s'enregistre ni n'avance. */
let vu = null, gele = '', repare = 0, copie = false;
const sauver = () => {
  if (gele) return;
  try { const la = localStorage.getItem(CLE); if (la !== null && la !== vu) { pause(); return; } const x = JSON.stringify(S); localStorage.setItem(CLE, x); vu = x; } catch (e) { /* stockage indisponible */ }
};
const mettreDeCote = () => { try { if (Object.keys(localStorage).some((k) => k.startsWith(CLE + '-copie-') && localStorage.getItem(k) === vu)) return true; localStorage.setItem(`${CLE}-copie-${Date.now()}`, vu); return true; } catch (e) { return false; } };
/* Une partie qu'on ne sait pas lire n'est jamais écrasée sans copie ni question. */
const charger = () => {
  try { vu = localStorage.getItem(CLE); } catch (e) { return null; }
  if (vu === null) return null;
  try { const l = lirePartie(vu); repare = l.repare; if (JSON.parse(vu).v < l.s.v) mettreDeCote(); /* la partie d'avant la conversion */ if (repare) copie = mettreDeCote(); return l.s; } catch (e) { gele = 'illisible'; copie = mettreDeCote(); return null; }
};
const nb = (n) => Math.round(n).toLocaleString('fr-FR');
/* Dans la barre du haut, la place est comptée : au-delà, on abrège. Le magasin et le survol donnent le nombre exact. */
const nbBarre = (n, k) => (n >= 1e8 || (n >= 1e6 && k !== 'or') ? `${nb(Math.floor(n / 1e6))}\u00a0M` : n >= 1e5 && k !== 'or' ? `${nb(Math.floor(n / 1000))}\u00a0k` : nb(n));
const pct = (x) => Math.round(x * 100) + '\u00a0%';
const pl = (n, m) => `${nb(n)} ${m}${n > 1 ? 's' : ''}`;
const min1 = (t) => t.replace(/^L/, 'l');
const de = (n) => (/^[AEIOUYÉH]/.test(n) ? "d'" : 'de ') + n;
function duree(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)); if (s < 60) return s + ' s';
  const m = Math.floor(s / 60); if (m < 60) return m + ' min' + (s % 60 ? ' ' + String(s % 60).padStart(2, '0') : '');
  return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
}
const coutTxt = (c) => Object.entries(c).map(([k, v]) => `${nb(v)} ${nomRes(k, v)}`).join(', ');
const bt = (a, t, o = {}) => `<button data-a="${a}" ${o.id ? `id="${o.id}"` : ''} class="${o.c || ''}" ${o.on === undefined ? '' : `aria-pressed="${!!o.on}"`} ${o.off ? 'disabled' : ''} ${o.x || ''}>${t}</button>`;
/* L'icône d'une statistique. Une résistance montre un bouclier et son élément : la couleur ne dit jamais tout. */
const icoSt = (st, t = 2) => (st[0] === 'r' ? `<i class="duoico">${img(sprite(ICONES_STATS.bouclier, { u: STATS[st].c, U: STATS[st].c }), t)}${img(sprite(ICONES_STATS[Object.keys(RES).find((e) => RES[e] === st)]), t)}</i>` : img(sprite(ICONES_STATS[st]), t));
const stTxt = (st, v) => `<span class="stat" style="color:${STATS[st].c}">${icoSt(st)} ${nb(v)}${STATS[st].u || ''} ${STATS[st].n.toLowerCase()}</span>`;
/* Version courte pour les listes : l'icône et le nombre, le nom restant au survol et aux lecteurs d'écran. */
const stPuce = (st, v) => `<span class="stat" title="${STATS[st].n}" style="color:${STATS[st].c}">${icoSt(st)} ${nb(v)}${STATS[st].u || ''}<span class="lecteur"> ${STATS[st].n.toLowerCase()}</span></span>`;
/* Un coût en icônes. detail : dit aussi ce qui manque. */
const icoRes = (k, t = 1.5) => img(k === 'or' ? spriteIcone('or') : spriteMat(k), t);
const coutIco = (c, detail) => `<span class="cout">${Object.entries(c).map(([k, v]) => { const la = stock(k) >= v; return `<span class="jeton ${detail ? (la ? 'ok' : 'no') : ''}">${icoRes(k)} ${detail && !la ? `${nb(stock(k))} sur ` : ''}${nb(v)} ${nomRes(k, v)}</span>`; }).join(' ')}</span>`;
/* Une jauge. Sa valeur est toujours écrite à côté. */
const barre = (part, c = '') => `<div class="bar ${c}"><i style="width:${Math.max(0, Math.min(1, part)) * 100}%"></i></div>`;
const crans = (n, max) => `<span class="crans" aria-hidden="true">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'la' : ''}"></i>`).join('')}</span>`;

/* Dit ce qu'il manque pour payer ; vide si on peut. */
const manqueTxt = (c, debut = 'Il manque') => { const m = manqueCout(c); return Object.keys(m).length ? `<small class="no">${debut} ${coutTxt(m)}</small>` : ''; };

let onglet, choix, fiche, vueScene, echoVu, echoDeg, lot = 1, message, volet, filtre, tri = 'rang', lotQ = 0, lotIds = [], vus, pour, djOuvert, dernierRetour, lotAchat = 1, avantCodex, voletF, petites, toutes;
const auDebut = () => { onglet = 'forge'; voletF = 'forger'; petites = toutes = false; choix = { set: 0, slot: 'arme', type: 'marteau', facon: 'equilibree', lent: false, aide: '' }; echoVu = false; echoDeg = 0; fiche = 0; message = ''; volet = 'pieces'; avantCodex = { onglet: 'forge', y: 0 }; filtre = 'tout'; vus = TRANCHE; pour = null; djOuvert = false; dernierRetour = ''; vueScene = null; };
const TRANCHE = 30, TRIS = { rang: { n: 'Rang', f: (a, b) => SETS[b.set].rang - SETS[a.set].rang || jetMoyen(b) - jetMoyen(a) }, qualite: { n: 'Qualité', f: (a, b) => b.q - a.q || jetMoyen(b) - jetMoyen(a) }, recent: { n: 'Plus récent', f: (a, b) => b.id - a.id }, prix: { n: 'Moins cher', f: (a, b) => prixObjet(a) - prixObjet(b) } };
auDebut();
/* L'écho regardé dans Donjons : S.sel garde le dernier vrai donjon. echoAFaire : null une fois ses trois degrés vaincus. */
const echoIci = () => (echoVu ? echoSemaine() : null), echoAFaire = () => { const E = echoSemaine(); return E && !E.vaincu ? E : null; }, degreEcho = () => Math.min(2, Math.max(S.semaine.fait, echoDeg));
/* Donjon pour lequel on équipe : celui choisi dans Donjons, sauf si le joueur en vise un autre dans Aventuriers. L'écho compte comme un donjon, numéro ECHO. */
const cible = () => { const d = pour === null ? (echoVu ? ECHO : S.sel) : pour; return d === ECHO && !echoAFaire() ? S.sel : d; }, cibleM = () => (cible() === ECHO ? degreEcho() : cible() === S.sel ? S.selM : 0);
/* L'écho ne rapporte pas de butin : on n'y cherche que la force. */
const butIci = (d) => (d === ECHO ? 'force' : S.but), lieuTxt = (d) => (d === ECHO ? "l'écho de la semaine" : min1(DONJONS[d].n)), dansLieu = (d) => (d === ECHO ? `${lieuTxt(d)}, degré ${degreEcho() + 1}` : lieuTxt(d));
/* Volets dépliés, gardés d'un redessin à l'autre. */
const ouverts = new Set(), pli = (id, titre, corps) => `<details id="${id}" ${ouverts.has(id) ? 'open' : ''}><summary>${titre}</summary>${corps}</details>`;
const liste = (id, nom, l, v) => `<label class="champ"><b>${nom}</b><select id="${id}">${l.map(([k, n]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
const equipeTxt = (l) => l.map((h) => def(h).n).join(', ').replace(/, ([^,]*)$/, ' et $1');
const cessionTxt = (r) => (r.objets.length === 1 ? nomObjet(r.objets[0]) : r.objets.length ? pl(r.objets.length, 'pièce') : coutTxt(r.mats));
const ONGLETS = { forge: 'Forge', magasin: 'Magasin', donjons: 'Donjons', heros: 'Aventuriers', guilde: 'Guilde' }; /* le codex s'ouvre en haut, à côté de l'écrou */

/* ---------- Sprites utiles ---------- */
const icone = (slot, set, t = 2.5, type = 'epee', o = null) => img(spriteObjet(slot, set, type, estEclatant(o)), t);
const portrait = (h) => heros(def(h), Object.fromEntries(Object.entries(tenue(h)).map(([s, o]) => [s, SETS[o.set].col])), optionsTenue(tenue(h)));

/* ---------- Écrans ---------- */
function rangAmelio(k) {
  const u = AMELIOS[k], l = am(k), c = l < u.max && u.cout(l);
  return `<div class="up li"><span class="tuile">${img(spriteIcone(u.icone || k), 2.5)}</span><div><h3>${u.n} <span class="soft">niveau ${u.zero ? l : l + 1}</span></h3>${u.zero ? crans(l, u.max) : crans(l + 1, u.max + 1)}<p class="soft">${u.fx(l)}</p>${c ? `<p class="ok">Ensuite : ${u.fx(l + 1)}</p>${manqueTxt(c)}` : ''}</div>${c ? bt('am:' + k, `Améliorer<small>${coutIco(c)}</small>`, { off: !peutPayer(c) }) : '<b class="or">Maximum</b>'}</div>`;
}
const lignesObjet = (o) => `<div class="ln">${Object.entries(statsObjet(o)).map(([s, v]) => stPuce(s, v)).join('')}</div>`;
const qualite = (o) => `<b style="color:${QUALITES[o.q].c}">${QUALITES[o.q].n}</b>`;
const faconTxt = (o) => (o.facon ? `, façon ${FACONS[o.facon].n}` : '');
const qualiteTxt = (o) => `Qualité ${qualite(o)}${faconTxt(o)}${o.eveil ? ', éveillée' : ''}`;
/* Une petite icône, ou rien tant qu'elle n'est pas dessinée. */
const ico = (k, t = 2) => (ICONES[k] ? img(spriteIcone(k), t) : ''), icoPetite = (k, t = 2) => (ICONES_STATS[k] ? img(sprite(ICONES_STATS[k]), t) : '');
/* fidele : celui de l'aventurier qui la porte, voir COMPETENCES. */
const bonusTxt = (set, n, fidele) => Object.entries(bonusSet(Array(n).fill({ set }), fidele).b).map(([st, v]) => `<span style="color:${STATS[st].c}">+${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}${STATS[st].u || ''} ${STATS[st].n.toLowerCase()}</span>`).join(', ');
const bossTxt = (d) => maj(DONJONS[d].boss) + (DONJONS[d].nomBoss ? `, ${DONJONS[d].nomBoss}` : '');
/* Tant que le codex cache quelque chose, la réussite et la force ne sont que des estimations. */
const estimee = (d) => (codexSu(d) ? '' : ' estimée');

/* ---------- Façon de combattre d'un boss ---------- */
const icoMeca = (x, t) => { const k = x.t !== 'garde' ? x.t : x.st === 'precision' ? 'voile' : 'carapace'; return ICONES_STATS[k] ? img(sprite(ICONES_STATS[k]), t) : ''; };
/* Tant qu'aucune équipe ne l'a atteint, on ne dit rien. Sans équipe (codex), la parade n'apparaît pas. */
function mecaTxt(d, equipe, m) {
  const M = mecaConnues(d, equipe, m); if (!M) return '<div class="meca"><p class="soft">Le boss cache son jeu. Atteins-le pour le découvrir.</p></div>';
  const seule = M.l.length < 2, pares = M.l.filter((x) => x.moy !== null && (x.cible || x.moy > 0)), nom = (x) => (seule ? '' : `${icoMeca(x, 2)} <b>${x.n}</b>\u00a0: `), u = (x) => STATS[x.st].u || '';
  return `<div class="meca"><div class="face"><span class="mico">${seule ? icoMeca(M.l[0], 4) : ''}</span><div><small class="soft">${maj(DONJONS[d === ECHO ? S.semaine.d : d].boss)}</small><b class="nom">${M.n}</b></div></div><p>${M.phrase}</p>
    ${M.l.map((x) => `<div>${pares.includes(x) ? `<p>${nom(x)}${seule ? 'Parade' : 'parade'} moyenne <b class="${niveauChance(x.moy)}">${pct(x.moy)}</b></p>${barre(x.moy, niveauChance(x.moy))}<small>Ce qui aide\u00a0: ${x.aide}${x.cible ? `, ${nb(x.cible)}${u(x)} pour tout parer` : ''}</small>` : `<p>${seule ? '' : `${icoMeca(x, 2)} <b>${x.n}</b>. `}Ce qui aide\u00a0: ${x.aide}</p>`}</div>`).join('')}
    ${pares.length ? pli('parades', 'Parade de chacun', pares.map((x) => `${seule ? '' : `<p><b>${x.n}</b></p>`}${x.q.map(({ h, q, a }) => `<div class="qual"><span>${def(h).n}${x.cible ? `<small class="soft">${nb(a)} sur ${nb(x.cible)}${u(x)}</small>` : ''}</span>${barre(q, niveauChance(q))}<b>${pct(q)}</b></div>`).join('')}`).join('')) : ''}</div>`;
}

/* ---------- Compétences ---------- */
/* Les choix faits et ceux qui attendent. Les options s'ouvrent dans une fenêtre. */
function competences(h) {
  const l = optionsComp(h), suivant = l.find((p) => !p.ouvert);
  return `<div id="comps" class="pile"><h3>Compétences</h3>${l.filter((p) => p.ouvert).map((p) => { const o = p.options.find((x) => x.pris); return `<div class="comp"><div>${o ? `<b>${o.n}</b><small>${o.t}</small>` : `<b class="or">À choisir</b><small>Niveau ${p.niv} atteint, choix gratuit</small>`}</div>${bt(`apprendre:${h}:${p.rang}`, o ? 'Changer' : 'Choisir', { c: o ? '' : 'go' })}</div>`; }).join('')}${suivant ? `<p class="soft">${suivant.rang ? 'Prochain' : 'Premier'} choix au niveau ${suivant.niv}.</p>` : ''}</div>`;
}

/* ---------- Forge et commandes ---------- */
const FACONS_TXT = {
  equilibree: 'Rien de plus, rien de moins.', tranchante: "Plus d'élément, moins de vitalité. Pour qui frappe.", massive: "Plus de vitalité, moins d'élément. Pour qui encaisse.",
  gardienne: "Plus de résistance, moins d'élément. Quand un donjon l'exige.", precise: 'Vise la précision et le critique, au prix de la vitalité.', fureteuse: 'Plus de butin, moins de vitalité. Pour un donjon bien maîtrisé.',
};
const typeChoisi = () => (choix.slot === 'arme' ? choix.type : undefined);
const faconsIci = () => (faconsOuvertes() ? faconsPossibles(choix.set, choix.slot, typeChoisi()) : ['equilibree']);
const faconChoisie = () => (faconsIci().includes(choix.facon) ? choix.facon : 'equilibree');
const lenteChoisie = () => choix.lent && lenteOuverte(), aideChoisie = () => (S.aides[choix.aide] > 0 ? choix.aide : '');
const nomFile = (f) => nomObjet({ ...f, plus: 0 }) + faconTxt(f) + (f.lent ? ', forge lente' : '') + (f.aide ? `, ${AIDES[f.aide].n}` : '');
/* La file avance toute seule : on désigne une pièce par sa place et par ce qu'elle est. */
const cleFile = (f) => [f.set, f.slot, f.type || '', f.facon || '', f.lent || '', f.aide || ''].join('-');
const chanceQualite = (set, q, o) => chancesPiece(set, o).slice(q).reduce((a, b) => a + b, 0);
const vouluTxt = (c) => (c.but === 'qualite' ? `Qualité ${QUALITES[c.val].n} ou mieux` : c.but === 'facon' ? `Façon ${FACONS[c.val].n}` : `Renforcement +${c.val} ou plus`);
const cleCommande = (c) => [c.set, c.slot, c.type || '', c.but, c.val].join('-');
/* Pourquoi une commande ne peut pas encore être livrée. */
function attenteCommande(c) {
  const o = Object.values(S.objets).filter((x) => convient(x, c) || renforcable(x, c)), h = o.map((x) => porteur(x.id)).find((x) => x >= 0), v = o.find((x) => voyageDe(x.id));
  if (S.file.some((f) => f.set === c.set && f.slot === c.slot && f.type === c.type && (c.but !== 'facon' || f.facon === c.val))) return 'en cours de forge';
  return h !== undefined ? `portée par ${def(h).n}` : v ? 'pièce en route' : o.length ? 'pièce verrouillée' : 'aucune pièce ne convient';
}
function commande(c, i) {
  const l = piecesCommande(c), r = l.length ? [] : piecesARenforcer(c), k = `${i}:${cleCommande(c)}`;
  return `<div class="commande"><div class="face">${icone(c.slot, c.set, 2.5, c.type)}<div><b>${nomObjet({ ...c, plus: 0 })}</b><br>${vouluTxt(c)}<small>Récompense : <b class="or">${coutIco(c.gain)}</b></small></div></div>
    <div class="trio">${r.length ? bt('preparer:' + k, `Renforcer<small>${pl(r.length, 'pièce')} au stock</small>`, { c: 'go' }) : bt('livraison:' + k, `Livrer<small>${l.length ? `${pl(l.length, 'pièce')} au choix` : attenteCommande(c)}</small>`, { c: 'go', off: !l.length })}${bt('voircommande:' + k, 'Voir le plan')}${bt('garder:' + k, c.garde ? 'Gardée' : 'Garder', { on: c.garde })}</div></div>`;
}
const vueCommandes = () => `<section class="box" id="commandes"><h2 tabindex="-1">Commandes de la guilde</h2>${S.commandes.liste.length ? `<div class="colonnes">${S.commandes.liste.map(commande).join('')}</div>` : '<p>Tout est livré.</p>'}<p class="soft li">Nouvelles commandes dans <span data-commandes></span>. Tu peux en garder une : elle reste jusqu'à sa livraison.</p></section>`;
/* Commande que le plan affiché peut remplir : la chance d'y arriver, ou ce qu'il faut choisir. */
function plansCommandes() {
  const { set, slot } = choix;
  return S.commandes.liste.filter((c) => commandesOuvertes() && c.set === set && c.slot === slot && c.type === typeChoisi()).map((c) => `<p class="or">Commande : ${min1(vouluTxt(c)).toLowerCase()}${c.but === 'qualite' ? `, ${pct1(chanceQualite(set, c.val, { lent: lenteChoisie(), aide: aideChoisie() }))} de chance par pièce` : c.but === 'plus' ? ', à renforcer une fois forgée' : faconChoisie() === c.val ? ', bien choisie' : ', à choisir dans les façons'}.</p>`).join('');
}

/* ---------- Voies ---------- */
/* Rien tant qu'aucune voie du lieu n'est ouverte. Une voie choisie se replie. */
function voies(g) {
  const l = etatVoies(g); if (!l.some((v) => v.ouverte)) return '';
  const option = (v, o) => bt(`voie:${v.cle}:${o.cle}`, `${o.n}${o.pris ? ', ton choix' : ''}<small>${o.t}${v.choix && !o.pris ? `<br><span class="or">Changer\u00a0: ${nb(v.cout.or)} or</span>${v.payable ? '' : `, il manque ${coutTxt(manqueCout(v.cout))}`}` : ''}</small>`, { on: o.pris, off: !o.pris && !v.payable });
  return `<div id="voies" class="pile li"><h3>Voies\u00a0: choisis ta façon de faire</h3>${l.map((v) => { const pris = v.options.find((o) => o.pris), choixV = `<div class="pile voie">${v.options.map((o) => option(v, o)).join('')}</div>`; return !v.ouverte ? `<p class="soft">${v.n}. ${v.ouvre}.</p>` : pris ? pli('voie-' + v.cle, `${v.n}\u00a0: ${pris.n}`, choixV) : `<div><p><b>${v.n}</b> <span class="or">À choisir</span></p>${choixV}</div>`; }).join('')}</div>`;
}

/* ---------- Visiteurs ---------- */
/* Les habits d'aventuriers, en d'autres couleurs. */
const ALLURES = {
  colporteur: { cheveux: '#5a3a22', habit: ['#c79a3a', '#8a6420'], coiffe: 'chapeau', sansArme: 1 }, apprentie: { cheveux: '#d9622b', habit: ['#4fa08a', '#2f6b5c'], longs: 1, arme: 'marteau' },
  collectionneur: { cheveux: '#dfe6ee', habit: ['#8c3f7a', '#5a2450'], longs: 1, sansArme: 1 }, filon: { cheveux: '#3a2a22', habit: ['#8d8f9c', '#5b5d6b'], barbe: 1, arme: 'marteau' },
  maitre: { cheveux: '#e6e2da', habit: ['#7a3b2a', '#4f2318'], barbe: 1, arme: 'marteau' }, rouille: { cheveux: '#2c2238', habit: ['#a35a3a', '#6e3820'], coiffe: 'capuche', sansArme: 1 },
};
const nomAide = (k) => `${icoPetite(k, 1.5)} ${AIDES[k].n}`, prendTxt = (o) => (o.piece ? nomObjet(o.piece) : o.aide ? `1 ${AIDES[o.aide].n}` : coutTxt(o.gain));
function visiteur() {
  const v = visiteurPresent(); if (!v) return '';
  const veut = v.offres[0].livre, piece = (v.offres.find((o) => o.piece) || {}).piece, objet = veut || piece;
  const offre = (o) => { const paye = Object.keys(o.cout).length, quoi = o.piece ? 'La sauver' : o.aide ? nomAide(o.aide) : `${v.cle === 'rouille' ? 'La fondre<br>' : ''}${coutIco(o.gain)}`;
    return bt(`repondre:${v.cle}:${o.i}`, `${o.livre ? 'Livrer contre<br>' : ''}${quoi}<small>${o.aide ? AIDES[o.aide].t : paye ? `${o.piece ? 'pour ' : 'à moitié prix, '}${coutIco(o.cout)}${o.payable ? '' : `<br>il manque ${coutTxt(o.manque)}`}` : ''}</small>`, { off: !o.payable, c: 'offre' }); };
  return `<section class="box visiteur" id="visiteur"><div class="face">${img(heros(ALLURES[v.cle]), 2.5)}<div><h2>${v.n}</h2><p>${v.texte}</p></div></div>
    ${objet ? `<div class="face">${icone(objet.slot, objet.set, 2.5, objet.type)}<div><b>${nomObjet({ ...objet, plus: 0 })}</b>${veut ? `<small>${vouluTxt(veut)}${v.offres[0].pieces.length ? '' : `, ${attenteCommande(veut)}`}</small>` : `${lignesObjet(piece)}<small>${qualiteTxt(piece)}</small>`}</div></div>` : ''}
    <div class="offres">${v.offres.map(offre).join('')}${veut && !v.offres[0].pieces.length ? bt(`plan:${veut.set}:${veut.slot}:${veut.type || ''}`, 'Voir le plan') : ''}${bt(`repondre:${v.cle}:-1`, 'Laisser passer')}</div></section>`;
}

/* ---------- Conseils d'équipement ---------- */
/* But d'« Équiper vite ». Au tout début, seule la force compte : le choix reste caché. */
const choixBut = () => (S.ouvert > 1 && (onglet !== 'heros' || cible() !== ECHO) ? `<div><h3>Équiper vite cherche</h3><div class="g2 sous">${bt('but:force', 'La force<small>pour réussir</small>', { on: S.but === 'force' })}${bt('but:butin', 'Le butin<small>le plus par heure</small>', { on: S.but === 'butin' })}</div></div>` : '');
const REPLI = `Tenue de force gardée : la réussite serait sous ${pct(BUTIN_CHANCE)}, trop peu pour viser le butin.`;
const faibleTxt = (p, h, nom) => {
  const enFile = !p.achat && S.file.some((f) => f.set === p.set && f.slot === p.slot && f.type === p.type);
  return `<div class="annule faible"><p>Point faible${nom ? ` ${de(def(h).n)}` : ''} : ${nomPiece(p.slot, p.type).toLowerCase()}.<br><b class="or">${nomObjet({ ...p, plus: 0 })}, ${p.gain > 1 ? 'bien plus de force' : '+' + pct(p.gain)}</b>${enFile ? ', en cours de forge' : ''}</p>${p.achat ? bt('aller:magasin:marchand', 'Voir le marchand') : bt(`plan:${p.set}:${p.slot}:${p.type || ''}`, 'Voir le plan')}</div>`;
};
const pct1 = (x) => (x * 100).toLocaleString('fr-FR', { maximumFractionDigits: x < 0.1 ? 1 : 0 }) + '\u00a0%';
const tableQualite = (set, o) => pli('qualites', `Fine ou mieux : ${pct1(chanceQualite(set, 2, o))}<small class="soft">Toutes les chances de qualité, maîtrise ${maitrisePiece(set, o)}</small>`, `${chancesPiece(set, o).map((c, i) => `<div class="qual"><span style="color:${QUALITES[i].c}">${maj(QUALITES[i].n)}</span><div class="bar"><i style="width:${c * 100}%;background:${QUALITES[i].c}"></i></div><b>${pct1(c)}</b></div>`).join('')}<small class="soft">La maîtrise vient de tes outils, de l'enclume et du foyer${lenteOuverte() ? ', de la forge lente' : ''}${nbPoincons() ? ', de tes poinçons' : ''} : plus elle monte, plus les belles qualités sortent.</small>`);
const porteursDe = (type) => { const l = S.heros.map((_, h) => def(h)).filter((x) => x.arme === type).map((x) => x.n); return l.length ? 'pour ' + l.join(', ') : 'personne pour l\'instant'; };
const connus = (set) => SETS[set].slots.filter((s) => S.plans[set + '-' + s]).length;
/* ---------- Donjons et écho ---------- */
/* Le donjon dont on voit le décor : celui de l'écho quand on le regarde. */
const donjonVu = () => (echoIci() ? S.semaine.d : S.sel), nomVoyage = (e) => (e.echo ? `Écho\u00a0: ${DONJONS[e.d].n}, degré ${e.echo.deg + 1}` : `${DONJONS[e.d].n}${e.m ? `, menace ${e.m}` : ''}`);
const resteEcho = ({ reste }) => `encore ${reste >= JOUR ? pl(Math.floor(reste / JOUR), 'jour') : reste >= HEURE ? `${Math.floor(reste / HEURE)} h` : "moins d'une heure"}`;
const attenteEquipe = () => (!S.heros.some((_, h) => !enRoute(h)) ? 'Tous tes aventuriers sont en donjon.' : 'Choisis au moins un aventurier.');
/* La réussite de l'équipe choisie, ce qui la freine, et la pièce qui l'aiderait le plus. m : menace, ou degré de l'écho. */
function bilanEquipe(d, m, f) {
  const seul = S.equipe.length > 0, g = seul && diagnostic(f, d), est = estimee(d), attente = attenteEquipe(), faible = S.victoires[0] && f.chance < 1 && S.equipe.map((h) => ({ h, p: pointFaible(h, d, m) })).filter((x) => x.p).sort((a, b) => b.p.gain - a.p.gain)[0];
  const cause = !g ? '' : g.quoi === 'seuil' ? `${STATS[g.s].n} : ${nb(g.a)} sur ${nb(g.v)}${STATS[g.s].u || ''}, il manque ${nb(g.manque)}.` : (g.quoi === 'degats' ? "Ce sont surtout les dégâts qui manquent." : "C'est surtout l'encaisse qui manque.") + (g.parade ? ` Face au boss, vise ${nb(g.parade.cible)}${STATS[g.parade.st].u || ''} de ${STATS[g.parade.st].n.toLowerCase()}.` : '');
  return `${seul ? `<div class="bilan"><p class="gros"><b class="${niveauChance(f.chance)}">${pct(f.chance)}</b> de réussite${est}</p>${barre(f.chance, niveauChance(f.chance))}${est ? '<p class="soft">Le codex ne sait pas encore tout de ce donjon.</p>' : ''}${cause ? `<p class="${f.chance < 1 ? 'no' : ''}">${cause}</p>` : '<p class="ok">Ton équipe est prête.</p>'}</div>${faible ? faibleTxt(faible.p, faible.h, true) : ''}` : `<p class="soft">${attente}</p>`}`;
}
const choixEquipe = () => `<div><h3>Équipe (${EQUIPE_MAX} au maximum)</h3><div class="g3 sous">${S.heros.map((x, h) => bt('eq:' + h, `${img(portrait(h), 2.5)}${def(h).n}<small>${enRoute(h) ? 'en donjon' : maj(def(h).job) + ' ' + x.niv}</small>`, { on: S.equipe.includes(h), off: enRoute(h) })).join('')}</div></div>`;
/* La barre du bas : l'équipe à envoyer, ou le prochain retour si tout le monde est pris. */
function barreEnvoi(titre, d, f, boutons) {
  const plein = S.exp.length >= expMax(), seul = S.equipe.length > 0, attente = attenteEquipe(), est = estimee(d), suivant = [...S.exp].sort((a, b) => retourPrevu(a) - retourPrevu(b))[0];
  return `<div class="barre ${plein ? 'partie' : ''}" id="barre" tabindex="-1" role="group" aria-label="Envoyer l'équipe">${plein ? `<div><p class="ok">${S.exp.length > 1 ? 'Toutes tes équipes sont en route.' : 'Ton équipe est en route.'}</p><p>${S.exp.length > 1 ? 'Premier retour' : 'Retour'} dans <span data-reste="${suivant.equipe[0]}"></span>.${am('cartes') < AMELIOS.cartes.max ? ' Pour en envoyer une de plus, améliore la salle des cartes.' : ''}</p></div>${am('cartes') < AMELIOS.cartes.max ? bt('aller:guilde', 'Voir la guilde') : ''}`
      : `<div>${seul ? `<p><b>${titre}</b></p><p>Réussite${est} <b class="or">${pct(f.chance)}</b>, durée <b class="or">${duree(f.dur)}</b></p>` : `<p><b>${titre}</b></p><p>${attente}</p>`}</div><div class="envoi">${boutons}</div>`}</div>`;
}
function ficheDonjon(d) {
  S.selM = Math.min(S.selM, S.menace[d]); const D = DONJONS[d], m = S.selM, f = estimer(S.equipe, d, m), seul = S.equipe.length > 0, est = estimee(d), poincon = S.menace[d] >= MENACE_MAX || S.poincons[d];
  const table = tableButin(d, m, f.butin || 0, niveauMoyen(S.equipe)), sv = seuilsDe(d, m), k = (1 + 0.6 * m) * (1 + bonusCodex(d, 'butin'));
  return { corps: `<div class="face">${vignette(d, true)}<div><h2>${D.n}</h2><p class="soft">Niveau conseillé ${D.niv}, ${duree(D.dur)}</p></div></div>
      ${!S.victoires[d] && recit(d, 'decouverte') ? `<p class="recit">${recit(d, 'decouverte')}</p>` : ''}
      ${bilanEquipe(d, m, f)}
      ${infosMonstre(d)}${mecaTxt(d, S.equipe, m)}
      ${choixEquipe()}
      ${seul ? `${choixBut()}${bt('vite', `Équiper vite toute l'équipe<small>${S.but === 'butin' ? 'pour le butin de ce donjon' : 'avec le meilleur du stock pour ce donjon'}</small>`)}` : ''}
      ${S.menace[d] ? `<div><h3>Menace</h3><p class="soft">Plus dur, mais plus de butin et d'expérience.</p><div class="g5 sous">${Array.from({ length: S.menace[d] + 1 }, (_, i) => bt('menace:' + i, i || 'Normal', { on: i === m })).join('')}</div>${poincon ? `<p class="sous">${ico(S.poincons[d] ? 'poincon' : ICONES.poinconVide ? 'poinconVide' : '')} ${S.poincons[d] ? 'Ton poinçon est posé ici.' : `Une victoire en menace ${MENACE_MAX} pose ton poinçon ici.`}</p>` : ''}</div>` : ''}
      ${Object.keys(sv).length ? `<div><h3>Indispensable, en moyenne dans l'équipe</h3>${Object.entries(sv).map(([s, v]) => { const x = f.seuils.find((y) => y.s === s); return `<div class="seuil"><span class="stat" style="color:${STATS[s].c}">${icoSt(s)} ${STATS[s].n}</span><b class="${x ? (x.ok ? 'ok' : 'no') : ''}">${x ? `${nb(x.a)} sur ` : ''}${nb(v)}${STATS[s].u || ''}</b>${x ? `${barre(x.a / v, x.ok ? 'ok' : 'no')}<small class="${x.ok ? 'ok' : 'no'}">${x.ok ? 'Atteint' : `Il manque ${nb(x.v - x.a)}`}</small>` : ''}</div>`; }).join('')}</div>` : ''}
      ${plansDonjon(d, f.butin)}
      ${seul ? pli('forces', `Force${est} ${nb(f.r * 100)}<small class="soft">Dégâts et encaisse de l'équipe</small>`, `<p class="soft">La force compare les dégâts et l'encaisse de l'équipe à ce donjon : vers 110, la victoire est presque sûre. Chaque combat a sa part de hasard, et l'équipe perd quand tous ses aventuriers sont à terre. Une statistique indispensable qui manque l'affaiblit fortement, mais ne lui interdit pas de partir.</p><p class="soft">L'encaisse est la vitalité, renforcée par la résistance à l'attaque de ce donjon.</p>${f.detail.map((x) => `<p>${def(x.h).n} : ${nb(x.mob.v)} dégâts${palier(d, 'faible') ? ' ' + stEl(x.mob.e) : ''}${!palier(d, 'boss') || x.mob.e === x.boss.e && Math.round(x.mob.v) === Math.round(x.boss.v) ? '' : `, ${nb(x.boss.v)} ${stEl(x.boss.e)} contre le boss`}. Encaisse ${nb(x.pv)}</p>`).join('')}`) : ''}
      ${pli('butin', `Butin : ${nb(D.or * k * (1 + 0.1 * am('comptoir')))} or et ${table.length} matériaux possibles`, `<p class="soft">Chance par monstre tué, ${D.tues} monstres par victoire. Les butins rares, en jaune, montent avec la forge, la guilde et le niveau de l'équipe : ×${bonusRare(niveauMoyen(S.equipe)).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} en ce moment.</p>
        ${table.map((x) => `<div class="drop">${pastille(x.k)}<span>${maj(nomRes(x.k))}${x.base < RARE ? ' <small class="soft">rare</small>' : ''}</span><b class="${x.base < RARE ? 'or' : ''}">${chance(x.p)}</b></div>`).join('')}`)}
      <p class="soft">Enchaîner : l'équipe repart toute seule à chaque retour, jusqu'à ${ENCHAINE_MAX / HEURE} h sans nouvelles de toi.</p>`,
    barre: barreEnvoi(`${D.n}${m ? `, menace ${m}` : ''}`, d, f, bt('partir:1', 'Envoyer et enchaîner', { c: 'go', off: !seul }) + bt('partir:0', 'Envoyer une fois', { off: !seul })) };
}
/* L'écho : la fiche d'un donjon, avec trois degrés à la place de la menace, sans butin ni plans. */
function ficheEcho(E) {
  const m = degreEcho(), titre = `Écho\u00a0: ${E.donjon}`, tete = `<div class="face">${vignette(E.d, true)}<div><h2>${icoPetite('echo', 3)} ${titre}</h2><p class="soft">Un donjon vaincu, qui se bat autrement. ${maj(resteEcho(E))}.</p></div></div>`;
  if (E.vaincu) return { corps: `${tete}<p class="ok">Vaincu. Un autre écho arrive lundi.</p>`, barre: '' };
  const regle = (M) => `<div class="meca"><b class="nom">${M.n}</b><p>${M.phrase}</p></div>`;
  if (E.enRoute) return { corps: `${tete}<p class="ok">Degré ${E.enRoute.echo.deg + 1} en cours, retour dans <span data-reste="${E.enRoute.equipe[0]}"></span>.</p>${regle(mecaVoyage(E.enRoute))}`, barre: '' };
  const f = estimer(S.equipe, ECHO, m), seul = S.equipe.length > 0, du = E.degres.filter((x) => !x.fait && x.deg <= m), gain = du.reduce((a, x) => { Object.entries(x.gain).forEach(([k, v]) => { a[k] = (a[k] || 0) + v; }); return a; }, {});
  return { corps: `${tete}
      <div class="g3">${E.degres.map((x) => bt('degre:' + x.deg, `Degré ${x.deg + 1}${x.fait ? '<small>vaincu</small>' : ''}`, { on: x.deg === m, off: x.fait })).join('')}</div>
      <p>Récompense\u00a0: ${coutIco(gain)}${du.filter((x) => x.aide).map((x) => ` <span class="jeton">${nomAide(x.aide)}</span>`).join('')}<small class="soft">Une fois par semaine${du.length > 1 ? ', degrés plus bas compris' : ''}. Plus le degré est haut, plus c'est dur. Ni butin de donjon ni plans ici.</small></p>
      ${bilanEquipe(ECHO, m, f)}${mecaTxt(ECHO, S.equipe, m)}${infosMonstre(E.d)}
      ${choixEquipe()}${seul ? bt('vite', "Équiper vite toute l'équipe<small>avec le meilleur du stock pour cet écho</small>") : ''}`,
    barre: barreEnvoi(`${titre}, degré ${m + 1}`, ECHO, f, bt('defier:' + m, "Envoyer l'équipe", { c: 'go seul', off: !seul })) };
}
/* ---------- L'écran de la forge ---------- */
/* Quatre volets : forger, les commandes, l'atelier que l'on améliore, et le visiteur quand il y en a un. */
function voletsForge() {
  const v = visiteurPresent(), l = S.commandes.liste, pretes = l.some((c) => piecesCommande(c).length), point = (t) => `<i class="point"></i><span class="lecteur">, ${t}</span>`;
  const volet = (k, i, t, plus = '') => bt('voletf:' + k, `${i}<span>${t}</span>${plus}`, { on: voletF === k });
  return `<div class="voletsf">${volet('forger', img(spriteIcone('enclume'), 2), 'Forger')}${commandesOuvertes() ? volet('commandes', ico('commande', 2), 'Commandes', l.length ? `<b class="nbr ${pretes ? 'pret' : ''}">${l.length}${pretes ? '<span class="lecteur">, à livrer</span>' : ''}</b>` : '') : ''}${volet('atelier', img(spriteIcone('outils'), 2), 'Atelier', voiesAChoisir('forge').length ? point('voie à choisir') : '')}${v ? volet('visiteur', img(heros(ALLURES[v.cle]), 1.5), 'Visiteur', point("t'attend")) : ''}</div>`;
}
/* Posé sur le décor : la pièce qui chauffe et la file. */
function hudForge() {
  const f = S.file[0]; if (!f) return '<div class="chauffe"><p><b>L\'enclume est libre.</b><br><span class="soft">Choisis une pièce à forger.</span></p></div>';
  return `<div class="chauffe"><div class="face"><span class="tuile">${icone(f.slot, f.set, 2.5, f.type)}</span><p class="x"><b>${nomFile(f)}</b><br><span class="soft">Reste <span id="freste"></span></span></p></div>${bt('file', `<b>File <span class="soft">${S.file.length} sur ${fileMax()}</span></b>${S.file.slice(1, 6).map((x) => icone(x.slot, x.set, 1.5, x.type)).join('')}`, { c: 'suivantes' })}<div class="bar"><i id="fbar"></i></div></div>`;
}
const fenetreFile = () => ouvrir(`<h2>La file de l'enclume</h2>${S.file.map((x, i) => `<div class="li obj file">${icone(x.slot, x.set, 2, x.type)}<div><b>${nomFile(x)}</b><small>${i ? `${duree(x.besoin)}${x.serie ? ', en fournée' : ''}` : "sur l'enclume"}</small></div>${bt(`annulerForge:${i}:${cleFile(x)}`, 'Retirer')}</div>`).join('')}<p class="soft">File : ${S.file.length} sur ${fileMax()}. Retirer une pièce rend tous ses matériaux${S.file.some((x) => x.aide) ? ' et son aide' : ''}.</p>${bt('fermer', 'Fermer', { c: 'go' })}`);
/* Le carnet : une ligne par panoplie, la plus récente en haut. Un plan à trouver n'est qu'une silhouette. */
const nomCourt = (s) => maj(s.n.replace(/^(du |des |de la |de l'|de |d')/, ''));
function carnetPlans() {
  const dispo = SETS.map((s, i) => [s, i]).filter(([s]) => s.don < S.ouvert), l = dispo.filter(([s]) => !!s.petite === petites).sort((a, b) => b[0].rang - a[0].rang || b[1] - a[1]), tete = l.slice(0, 4), ici = l.find(([, i]) => i === choix.set);
  /* Au téléphone, le carnet montre d'abord les quatre dernières et celle que l'on forge. */
  const plie = !toutes && l.length > 5, hors = (x) => plie && !tete.includes(x) && x !== ici;
  const plan = (s, i, k) => { const su = S.plans[i + '-' + k], voulu = commandesOuvertes() && S.commandes.liste.some((c) => c.set === i && c.slot === k), on = i === choix.set && k === choix.slot, nom = `${SLOTS[k].n} ${s.n}`; return bt(`plan:${i}:${k}`, `${icone(k, i, 2, k === 'arme' ? choix.type : undefined)}${voulu ? '<i class="sceau"></i>' : ''}`, { on, c: su ? '' : 'manque', x: `title="${nom}" aria-label="${nom}${su ? '' : ', plan à trouver'}${voulu ? ', commandée par la guilde' : ''}"` }); };
  return `<section class="carnet"><div class="page"><h2 class="lecteur">Plans de forge</h2>${dispo.some(([s]) => s.petite) ? `<div class="g2">${bt('petites:0', 'Grandes panoplies', { on: !petites })}${bt('petites:1', 'Petites panoplies', { on: petites })}</div>` : ''}
    <div class="rayon">${l.map((x) => { const [s, i] = x; return `<div class="rang ${hors(x) ? 'hors' : ''}"><div><b>${nomCourt(s)}</b><small>${connus(i)} sur ${s.slots.length}, ${s.metal}</small></div><div class="cases">${s.slots.map((k) => plan(s, i, k)).join('')}</div></div>`; }).join('')}</div>
    ${plie ? bt('toutes', `Voir les ${l.length} panoplies`, { c: 'deplier' }) : ''}${commandesOuvertes() && S.commandes.liste.length ? '<p class="soft legende"><i class="sceau"></i>Commandée par la guilde</p>' : ''}</div></section>`;
}
/* Les armes que quelqu'un porte d'abord, les autres repliées. */
function choixArmes() {
  if (choix.slot !== 'arme') return ''; const l = Object.keys(ARMES_TYPES).filter((k) => ARMES_TYPES[k].forge), portee = (k) => S.heros.some((_, h) => def(h).arme === k), vues = l.filter((k) => portee(k) || k === choix.type), autres = l.filter((k) => !vues.includes(k));
  const arme = (k) => bt('type:' + k, `${ARMES_TYPES[k].n}<small>${portee(k) ? porteursDe(k) : 'sans porteur'}</small>`, { on: k === choix.type });
  return `<div class="g2">${vues.map(arme).join('')}</div>${autres.length ? pli('armes', `Autres armes<small class="soft">${autres.map((k) => ARMES_TYPES[k].n.toLowerCase()).join(', ')}. Arcs et bâtons s'achètent chez le marchand.</small>`, `<div class="g2 sous">${autres.map(arme).join('')}</div>`) : ''}`;
}
function vueForger() {
  const { set, slot } = choix, s = SETS[set], type = typeChoisi(), cout = coutForge(set, slot), facons = faconsIci(), facon = faconChoisie(), lent = lenteChoisie(), aide = aideChoisie(), aides = aidesEnStock(), temps = (l) => duree(tempsPiece(set, slot, type, { facon, lent: l, aide })), serie = enSerie({ set, slot, ...(type ? { type } : {}), facon, lent }), nom = `${nomPiece(slot, choix.type)} ${s.n}`;
  const pourquoi = !S.plans[set + '-' + slot] ? `Ce plan tombe sur ${s.petite ? 'les monstres' : DONJONS[s.don].boss}, dans ${min1(DONJONS[s.don].n)}.` : !forgeable(set, slot) ? `Améliore le foyer pour travailler : ${s.metal}.` : S.file.length >= fileMax() ? `La file est pleine : ${fileMax()} pièces.${am('etabli') < AMELIOS.etabli.max && faconsOuvertes() ? " Améliore l'établi pour l'allonger." : ''}` : '';
  const ligne = (st) => { const o = { set, slot, type, plus: 0 }, fourche = (x) => `${nb(valeurLigne(x, st, 0))} à ${nb(valeurLigne(x, st, 1))}${STATS[st].u || ''}`, avant = fourche(o), apres = fourche({ ...o, facon }); return `<span class="stat" style="color:${STATS[st].c}">${icoSt(st)} ${avant === apres ? avant : `${avant} → <b>${apres}</b>`} ${STATS[st].n.toLowerCase()}</span>`; };
  return `<div class="etabli" id="plans">${carnetPlans()}
    <section class="box vedette"><div class="socle"><span class="chaude">${icone(slot, set, 6, type)}</span>${img(sprite(GRANDE_ENCLUME), 3, 'billot')}</div><h3 id="plan" class="nom" tabindex="-1">${nom}</h3><div class="ln">${lignes(set, slot).map(ligne).join('')}</div>${plansCommandes()}
      ${pli('bonus', `Bonus de panoplie<small class="soft">${s.petite ? `Petite panoplie de ${s.slots.length} pièces, à mélanger avec une grande` : `De 2 à ${s.slots.length} pièces portées ensemble`}</small>`, s.slots.slice(1).map((_, i) => `<p><b>${i + 2} pièces :</b> ${bonusTxt(set, i + 2)}</p>`).join(''))}</section>
    <section class="box"><h2>Comment ?</h2>${choixArmes()}
      ${facons.length > 1 ? `<div><b>Façon</b><div class="g2 sous facons">${facons.map((k) => bt('facon:' + k, `${ico('facon-' + k, 1.5)}${maj(FACONS[k].n)}`, { on: k === facon })).join('')}</div></div><p class="soft">${FACONS_TXT[facon]}</p>` : ''}
      ${lenteOuverte() ? `<div class="g2">${bt('lent:0', `Rapide<small>${temps(false)}</small>`, { on: !lent })}${bt('lent:1', `Lente<small>${temps(true)}, maîtrise +${LENT_MAITRISE}</small>`, { on: lent })}</div>` : ''}
      ${aides.length ? `<div>${liste('aide', "Aide d'enclume", [['', 'Aucune'], ...aides.map((x) => [x.cle, `${x.n} (${nb(x.nb)})`])], aide)}${aide ? `<p class="soft sous">${icoPetite(aide)} ${AIDES[aide].t}</p>` : ''}</div>` : ''}
      <div><div class="spectre" aria-hidden="true">${chancesPiece(set, { lent, aide }).map((c, i) => `<i style="flex-grow:${c};background:${QUALITES[i].c}"></i>`).join('')}</div>${tableQualite(set, { lent, aide })}</div></section></div>
    <div class="barre feu">${icone(slot, set, 2, type)}<div><b>${nom}</b>${pourquoi ? `<p class="no">${pourquoi}</p>` : coutIco(cout, true)}</div>${bt('forger', `Forger<small>${facon === 'equilibree' ? '' : `façon ${FACONS[facon].n}, `}${serie ? 'en fournée, ' : ''}${temps(lent)}</small>`, { c: 'go', off: pourquoi || !peutPayer(cout) })}</div>`;
}
const MACHINES = { foyer: [GRAND_FOYER, 3], enclume: [GRANDE_ENCLUME, 3], outils: [RATELIER, 3.5], etabli: [ETABLI, 3] };
function machine(k) {
  const u = AMELIOS[k], l = am(k), c = l < u.max && u.cout(l), [g, t] = MACHINES[k];
  return `<section class="box machine"><div class="dessin">${img(sprite(g), t)}</div><div><h2>${u.n}</h2><p class="soft">Niveau ${u.zero ? l : l + 1}</p>${u.zero ? crans(l, u.max) : crans(l + 1, u.max + 1)}<p>${u.fx(l)}</p>${c ? `<p class="ok">Ensuite : ${u.fx(l + 1)}</p>${manqueTxt(c)}` : ''}</div>${c ? bt('am:' + k, `Améliorer<small>${coutIco(c)}</small>`, { off: !peutPayer(c) }) : '<b class="or">Maximum</b>'}</section>`;
}
const vueAtelier = () => `<div class="machines">${Object.keys(MACHINES).filter((k) => k !== 'etabli' || am(k) || faconsOuvertes()).map(machine).join('')}</div><section class="box"><p>Renforcement des pièces : jusqu'à <b class="or">+${plusMax()}</b>. Les boss gardent d'autres plans de renforcement.</p>${voies('forge')}</section>`;

const ECRANS = {
  forge() {
    if ((voletF === 'visiteur' && !visiteurPresent()) || (voletF === 'commandes' && !commandesOuvertes())) voletF = 'forger';
    return voletsForge() + { forger: vueForger, commandes: vueCommandes, atelier: vueAtelier, visiteur }[voletF]();
  },
  /* Tout ce qui s'échange avec de l'or : ses pièces, ses matériaux, et ce que vend le marchand. */
  magasin() {
    const nLibres = libres().length;
    const tete = `<div class="g3 volets">${bt('volet:pieces', `Équipements<small>${pl(Object.keys(S.objets).length, 'pièce')}</small>`, { on: volet === 'pieces' })}${bt('volet:mats', 'Matériaux<small>vente, achat</small>', { on: volet === 'mats' })}${bt('volet:marchand', 'Marchand<small>arcs, bâtons</small>', { on: volet === 'marchand' })}</div>`;
    if (volet === 'marchand') return tete + marchand();
    if (volet === 'mats') return `${tete}${annulable()}<section class="box"><h2 class="lecteur">Matériaux</h2>${choixLot()}
      <div class="mats">${lignesMats()}</div>${S.ouvert < DONJONS.length ? "<p class=\"soft\">D'autres matériaux arrivent quand tu découvres de nouveaux donjons.</p>" : ''}
      <div class="li mat essence">${pastille('essence')}<div><b>Essence</b><small class="soft">Vient des pièces fondues. Elle sert à retremper une ligne d'une pièce.</small></div><b class="qte">${nb(S.essence)}</b></div></section>`;
    const L = Object.values(S.objets).filter((o) => filtre === 'tout' || o.slot === filtre).map((o) => ({ o, h: porteur(o.id) })).sort((a, b) => (a.h >= 0) - (b.h >= 0) || TRIS[tri].f(a.o, b.o) || b.o.id - a.o.id);
    const l = piecesLot(lotQ, filtre === 'tout' ? undefined : filtre);
    const demandee = (o) => commandesOuvertes() && S.commandes.liste.some((c) => convient(o, c));
    const ligne = ({ o, h }) => { const v = h < 0 && voyageDe(o.id); return `<div class="li obj piece">${icone(o.slot, o.set, 2.5, o.type, o)}<div><b>${nomObjet(o)}</b>${lignesObjet(o)}<small>${qualiteTxt(o)}${h >= 0 ? `, sur ${def(h).n}` : ''}${o.verrou ? ', verrouillée' : ''}${v ? `<br>En route, revient dans <span data-reste="${v.equipe[0]}"></span>` : ''}${h < 0 && demandee(o) ? '<br><b class="or">Convient à une commande</b>' : ''}</small></div><div class="duo">${h >= 0 ? bt(`gear:${h}:${o.slot}:ameliorer`, 'Voir') : `${bt('equipersur:' + o.id, 'Équiper sur…')}${v ? '' : bt('ameliorer:' + o.id, 'Améliorer')}${o.verrou || v ? '' : `${bt('vendreobj:' + o.id, `Vendre<small>+${nb(prixObjet(o))} or</small>`)}${bt('fondre:' + o.id, `Fondre<small>${coutTxt(gainCession([o], true))}</small>`)}`}`}${bt('verrou:' + o.id, o.verrou ? 'Déverrouiller' : 'Verrouiller', { on: o.verrou })}</div></div>`; };
    return `${tete}${annulable()}<section class="box"><h2>${pl(nLibres, 'pièce')} libre${nLibres > 1 ? 's' : ''}</h2>
      <div class="g2">${liste('filtre', 'Montrer', [['tout', 'Tout'], ...Object.entries(SLOTS).map(([k, v]) => [k, v.n])], filtre)}${liste('tri', 'Trier par', Object.entries(TRIS).map(([k, v]) => [k, v.n]), tri)}</div>
      ${pli('lot', 'Vendre ou fondre en lot', `<div class="pile">${liste('lotq', "Pièces libres, jusqu'à la qualité", QUALITES.slice(0, 4).map((q, i) => [i, q.n]), lotQ)}<p>${l.length ? `<b>${pl(l.length, 'pièce')}</b>${filtre === 'tout' ? '' : `, emplacement ${SLOTS[filtre].n.toLowerCase()} seulement`}.` : 'Aucune pièce ne correspond.'} <span class="soft">Les pièces portées, verrouillées, renforcées ou éveillées restent au stock.</span></p>
        <div class="g2">${bt('lotdem:vendre', `Vendre le lot<small>+${coutTxt(gainCession(l, false)) || '0 or'}</small>`, { off: !l.length })}${bt('lotdem:fondre', `Fondre le lot<small>+${coutTxt(gainCession(l, true)) || '0 essence'}</small>`, { off: !l.length })}</div></div>`)}
      ${L.slice(0, vus).map(ligne).join('') || '<p>Rien ici. Forge une pièce pour commencer.</p>'}
      ${L.length > vus ? bt('vus', `Voir la suite<small>${nb(L.length - vus)} autres pièces</small>`) : ''}</section>`;
  },
  donjons() {
    S.equipe = S.equipe.filter((h) => !enRoute(h)); const E = echoSemaine(), ici = echoIci(), { corps, barre: bas } = ici ? ficheEcho(ici) : ficheDonjon(S.sel), v = donjonVu();
    const voyages = [...S.exp].sort((a, b) => a.equipe[0] - b.equipe[0]), vu2 = voyageVu(), carte = (e) => bt('scene:' + e.equipe[0], `<span class="equipiers">${e.equipe.map((h) => img(portrait(h), 1.5)).join('')}</span><span><b>${nomVoyage(e)}</b><small>Retour dans <span data-reste="${e.equipe[0]}"></span></small><span class="bar avance"><i data-avance="${e.equipe[0]}"></i></span></span>`, { c: 'voyage', on: e === vu2 });
    return `<div class="colle">${expMax() > 1 || (voyages.length && !vu2) ? `<div class="voyages" role="group" aria-label="Expéditions en cours">${voyages.map(carte).join('')}${voyages.length < expMax() ? bt('scene:prep', `<span class="plus" aria-hidden="true">+</span><span><b>Expédition libre</b><small>${expMax() - voyages.length > 1 ? `${expMax() - voyages.length} équipes peuvent partir` : 'Une équipe peut partir'}</small></span>`, { c: 'voyage', on: !vu2 }) : ''}</div>` : ''}
      ${dernierRetour}
    <div class="two"><section class="box djs ${djOuvert ? 'ouvert' : ''}"><h2>Donjons</h2>${bt('djs', `${vignette(v)}<span>${ici ? 'Écho\u00a0: ' : ''}${DONJONS[v].n}<small>${djOuvert ? 'Replier la liste' : 'Changer de donjon'}</small></span>`, { c: 'dj changer', x: `aria-expanded="${djOuvert}"` })}<div class="liste">${E ? bt('echo', `${vignette(E.d)}<span>${icoPetite('echo')} Écho\u00a0: ${E.donjon}<small>${E.vaincu ? 'Vaincu, ' : E.fait ? `Degré ${E.fait} vaincu, ` : ''}${resteEcho(E)}</small></span>`, { c: 'dj', on: !!ici }) : ''}${DONJONS.map((x, i) => i < S.ouvert ? bt('dj:' + i, `${vignette(i)}<span>${x.n}${S.poincons[i] ? ` ${ico('poincon', 1)}<span class="lecteur">, poinçon posé</span>` : ''}<small>Niveau ${x.niv}, ${duree(x.dur)}<br>${pl(S.victoires[i] || 0, 'victoire')}, plans ${nbPlans(i).trouves} sur ${nbPlans(i).total}</small></span>`, { c: 'dj', on: !ici && i === S.sel }) : i === S.ouvert ? bt('', `???<small>Bats ${DONJONS[i - 1].boss} pour le trouver</small>`, { off: 1 }) : '').join('')}</div></section>
    <section class="box" id="fiche-dj">${corps}</section></div>
    ${bas}</div>`;
  },
  heros() {
    const h = fiche, H = S.heros[h], D = def(h), st = statsHeros(h), gear = Object.fromEntries(Object.entries(H.gear).map(([s, id]) => [s, S.objets[id]])), bs = bonusSet(gear), c = coutReset(h), faible = S.victoires[0] && pointFaible(h, cible(), cibleM()), dep = Object.values(H.alloc).some((v) => v), fidele = (COMPETENCES[H.comp[2]] || {}).fidele;
    return `<div class="g3">${S.heros.map((x, i) => bt('fiche:' + i, `${img(portrait(i), 2.5)}${def(i).n}<small>${maj(def(i).job)} ${x.niv}${x.pts ? `, ${pl(x.pts, 'point')}` : ''}${compAChoisir(i) ? `, ${pl(compAChoisir(i), 'compétence')}<i class="point"></i><span class="lecteur"> à choisir</span>` : ''}</small>`, { on: i === h })).join('')}</div>
    <div class="two"><section class="box"><div class="face"><span class="tuile">${img(portrait(h), 4)}</span><div><h2>${D.n}</h2><p>${maj(D.job)}, niveau ${H.niv}${enRoute(h) ? ', en donjon' : ''}<br>Ne porte que ${ARMES_TYPES[D.arme].pluriel}. Classe : ${CLASSES[D.classe].passif}<br>${D.talent === 'aucun' ? '' : `<span class="or">${TALENTS[D.talent].n}</span><br>`}Élément favori : ${stEl(D.el)} (+${Math.round((AFFINITE - 1) * 100)} % de dégâts)</p></div></div>
      <div><p>Expérience ${nb(H.xp)} sur ${nb(xpPour(H.niv))}</p><div class="bar"><i style="width:${H.xp / xpPour(H.niv) * 100}%"></i></div></div>
      <div class="st">${Object.entries(STATS).map(([k, s]) => `<div><span class="stat" style="color:${s.c}">${icoSt(k)} ${s.n}</span><b>${nb(st[k])}${s.u || ''}</b></div>`).join('')}</div>
      ${competences(h)}
      ${pli('aide-stats', 'À quoi servent ces statistiques', '<p class="soft">Un élément frappe fort les monstres qui le craignent. Critique : chaque point ajoute 1 % de dégâts. Précision : elle ne frappe pas plus fort, mais certains donjons en exigent un minimum.</p>')}
      <h3>Points à répartir : <span class="or">${H.pts}</span></h3><div class="pt" id="points">${Object.entries(POINT).map(([k, v]) => bt('pt:' + k, `<span class="stat">${icoSt(k)} ${STATS[k].n}</span><small>+${v.toLocaleString('fr-FR')} par point (${nb(H.alloc[k] || 0)})</small>`, { off: !H.pts })).join('')}</div>
      <div class="row">${bt('pas', `Placer par ${pas}`, {})}${bt('redis', `Tout redistribuer<small>${!dep ? 'aucun point placé' : c.or ? coutIco(c) : 'offert, une seule fois'}</small>`, { off: !dep || !peutPayer(c) })}${dep ? manqueTxt(c) : ''}</div>
      <div class="li">${bt('renvoyer:' + h, `Renvoyer ${D.n}`, { off: !peutRenvoyer() })}${peutRenvoyer() ? '' : `<small class="soft">${S.exp.length ? "Impossible tant qu'une équipe est en donjon." : 'La guilde garde au moins deux aventuriers.'}</small>`}</div></section>
    <section class="box"><h2>Équipement</h2>${liste('pour', 'Équiper pour', [...(echoAFaire() ? [[ECHO, `Écho, degré ${degreEcho() + 1}`]] : []), ...DONJONS.slice(0, S.ouvert).map((x, i) => [i, x.n])], cible())}${choixBut()}${bt('vite:' + h, `Équiper vite<small>${butIci(cible()) === 'butin' ? 'pour le butin de ce donjon' : `avec le meilleur du stock pour ${cible() === ECHO ? 'cet écho' : 'ce donjon'}`}</small>`, { c: 'go' })}${message ? `<p class="ok">${message}</p>` : ''}${faible ? faibleTxt(faible, h) : S.victoires[0] ? "<p class=\"soft\">Rien de mieux à forger pour l'instant.</p>" : ''}${enRoute(h) ? '<p class="soft">En donjon : un changement compte au prochain départ, et une pièce retirée revient avec l\'équipe.</p>' : ''}${Object.keys(SLOTS).map((s) => { const o = gear[s]; return `<div class="li obj">${o ? icone(s, o.set, 2.5, o.type) : img(sprite(s === 'arme' && D.arme !== 'epee' ? ARMES[D.arme] : OBJETS[s], { c: '#3f7376', d: '#2f5f62', w: '#3f7376', y: '#3f7376', Y: '#2f5f62', i: '#3f7376', b: '#2f5f62', f: '#2f5f62' }), s === 'arme' && D.arme !== 'epee' ? 3.4 : 2.5)}<div>${o ? `<b>${nomObjet(o)}</b>${lignesObjet(o)}<small>${qualiteTxt(o)}</small>` : `<b>${nomPiece(s, D.arme)}</b><br><span class="soft">Rien d'équipé</span>`}</div><div class="duo">${bt(`gear:${h}:${s}`, o ? 'Changer' : 'Choisir')}${o ? bt(`gear:${h}:${s}:ameliorer`, 'Améliorer') : ''}</div></div>`; }).join('')}
      ${bt('nu:' + h, 'Tout retirer', { off: !Object.keys(H.gear).length })}${Object.entries(bs.n).filter(([, n]) => n > 1).map(([set, n]) => `<p class="li"><b>Panoplie ${SETS[set].n}, ${n} pièces :</b> ${bonusTxt(set, n, fidele)}${bonusTxt(set, n, fidele) === bonusTxt(set, n) ? '' : ', Fidèle compris'}${n < SETS[set].slots.length ? `<small class="palier">À ${n + 1} pièces : ${bonusTxt(set, n + 1, fidele)}</small>` : ''}</p>`).join('')}</section></div>`;
  },
  codex() {
    return `<p>Plus tes aventuriers tuent un monstre, mieux la guilde le connaît. Un échec compte aussi, mais pour moins. Touche un monstre pour ouvrir sa fiche.</p><div class="two">${DONJONS.map((D, d) => {
      if (d >= S.ouvert) return `<section class="box"><div class="face"><span class="tuile">${img(spriteMonstre(D.mob, { teinte: OMBRE }), 2.5)}</span><div><h2>???</h2><p class="soft">Monstre jamais rencontré</p></div></div></section>`;
      const n = S.codex[d], suite = PALIERS.find((p) => n < p.n && !(p.id && palier(d, p.id))), recits = [recit(d, 'decouverte'), S.victoires[d] ? recit(d, 'victoire') : ''].filter(Boolean), sv = Object.entries(D.seuils);
      return `<section class="box fiche">${pli('codex-' + d, `${vignette(d)}<span><b class="nom">${D.nom}</b><small>Tués : ${nb(n)}${suite ? `, prochain palier à ${nb(suite.n)}` : ', tout est connu'}${S.poincons[d] ? ', poinçon posé' : ''}</small></span>`, `<div class="pile">${suite ? `<div><p>Prochain palier : ${nb(suite.n)}</p><div class="bar"><i style="width:${n / suite.n * 100}%"></i></div></div>` : '<p class="ok">Tout est connu sur ce monstre.</p>'}
        ${infosMonstre(d)}${mecaTxt(d)}
        ${recits.length ? `<div class="recit">${recits.map((x) => `<p>${x}</p>`).join('')}</div>` : ''}
        <div>${PALIERS.map((p) => { const ok = p.id ? palier(d, p.id) : n >= p.n; return `<div class="pal ${ok ? 'ok' : 'soft'}"><span>${p.t}</span><span>${ok ? 'acquis' : nb(p.n)}</span></div>`; }).join('')}</div>
        <div class="li"><h3>${D.n}</h3><p>Boss : ${bossTxt(d)}<br>${S.poincons[d] ? 'Ton poinçon est posé<br>' : S.menace[d] >= MENACE_MAX ? `Poinçon à poser : gagne en menace ${MENACE_MAX}<br>` : ''}Durée ${duree(D.dur)}, niveau conseillé ${D.niv}, ${D.tues} monstres par victoire<br>${sv.length ? 'Indispensable : ' + sv.map(([s, v]) => stTxt(s, v)).join(', ') : 'Aucune statistique indispensable'}<br>Panoplies : ${SETS[d + 1].n} (${connus(d + 1)} sur 5), ${SETS[GRANDES + d].n} (${connus(GRANDES + d)} sur ${SETS[GRANDES + d].slots.length})<br>Butin par monstre : ${tableButin(d).map((x) => `${nomRes(x.k)} ${chance(x.base)}`).join(', ')}</p></div></div>`)}</section>`;
    }).join('')}</div>`;
  },
  guilde() {
    const n = S.heros.length, L = lits(), R = S.recrues;
    const candidat = (c, i) => { const cl = CLASSES[c.def.classe], q = prixCandidat(c), T = TALENTS[c.def.talent]; return `<div class="li obj large">${img(heros({ habit: HABITS[c.def.classe], ...c.def, arme: cl.arme, coiffe: cl.coiffe }), 3)}<div><b>${c.def.n}</b>, ${cl.n[c.def.f ? 1 : 0]} niveau ${c.niv}<small>Porte ${ARMES_TYPES[cl.arme].pluriel}, élément favori : ${stEl(c.def.el)}<br>${cl.passif}<br><span style="color:${QUALITES[T.rang + 1].c}">${T.n}</span></small></div>${bt(`recruter:${i}:${c.def.n}`, `Recruter<small>${nb(q)} or${n >= L ? '<br>aucun lit libre' : S.or < q ? `<br>il manque ${nb(q - S.or)}` : ''}</small>`, { c: 'go', off: n >= L || S.or < q })}</div>`; };
    return `<div class="two"><section class="box"><h2>Recrutement</h2>${!am('bureau') ? `<p>Ouvre un bureau de recrutement pour faire venir de nouveaux aventuriers. La guilde a ${n} aventuriers pour ${L} lits.</p>${bt('am:bureau', `Ouvrir le bureau<small>${coutIco(AMELIOS.bureau.cout(0))}</small>`, { c: 'go', off: !peutPayer(AMELIOS.bureau.cout(0)) })}${manqueTxt(AMELIOS.bureau.cout(0))}`
      : `<p><b class="${n < L ? 'ok' : 'no'}">${n}</b> aventuriers pour ${L} lits.${n >= L ? ' Agrandis le dortoir pour recruter.' : ''}<br><span class="soft">Nouveaux candidats dans <span data-candidats></span>.</span></p>${R.liste.map(candidat).join('') || '<p>Plus personne pour le moment.</p>'}`}</section>
    <section class="box"><h2>Améliorer la guilde</h2>${Object.keys(AMELIOS).filter((k) => AMELIOS[k].g === 'guilde' && (k !== 'bureau' || am(k))).map(rangAmelio).join('')}${voies('guilde')}</section></div>${poincons()}`;
  },
};
/* Les seize poinçons, à partir de la première menace 4 ouverte. Chacun mène à son donjon. */
function poincons() {
  const n = nbPoincons(), fini = S.victoires[DONJONS.length - 1]; if (!n && !fini && !S.menace.some((m) => m >= MENACE_MAX)) return '';
  const place = (D, d) => { const la = S.poincons[d], connu = d < S.ouvert; return bt('aller:donjons:' + d, `${la ? ico('poincon') : ICONES.poinconVide ? ico('poinconVide') : '<i class="creux"></i>'}<span>${connu ? D.n : '???'}<small>${la ? 'Posé' : !connu ? 'À découvrir' : S.menace[d] >= MENACE_MAX ? 'À poser' : `Menace ${S.menace[d]} sur ${MENACE_MAX}`}</small></span>`, { off: !connu, c: la ? 'pose' : '' }); };
  return `<section class="box"><h2>${maitreGuilde() ? 'Maître de la guilde' : 'Tes poinçons'}</h2><p><b class="or">${n} sur ${DONJONS.length}</b>. Une victoire en menace ${MENACE_MAX} pose ton poinçon sur le donjon. Bonus en ce moment : <b class="ok">maîtrise +${POINCON_MAITRISE * n}</b> et <b class="ok">+${Math.round(POINCON_LIGNES * n * 100)} %</b> sur toutes tes pièces.</p>
    <div class="poincons">${DONJONS.map(place).join('')}</div>${fini ? bt('bilan', 'Revoir la victoire<small>et le bilan de ta partie</small>') : ''}</section>`;
}
/* Ce que la forge ne fait pas. */
function marchand() {
  const sets = SETS.slice(0, GRANDES).map((_, i) => i).filter(armeDebloquee).reverse(), porte = (k) => S.heros.some((_, h) => def(h).arme === k), types = [...TYPES_VENDUS].sort((a, b) => porte(b) - porte(a));
  const article = (type, set) => { const j = S.boutique.armes[type][set], o = { set, slot: 'arme', type, plus: 0, ...j }; return `<div class="li obj">${icone('arme', set, 2.5, type)}<div><b>${nomObjet(o)}</b>${j ? `${lignesObjet(o)}<small>${qualiteTxt(o)}</small>` : '<br><span class="soft">Vendu, attends le prochain arrivage</span>'}</div>${j ? bt(`arme:${type}:${set}:${j.q}`, `Acheter<small>${nb(PRIX_ARME[set])} or${S.or < PRIX_ARME[set] ? `<br>il manque ${nb(PRIX_ARME[set] - S.or)}` : ''}</small>`, { off: S.or < PRIX_ARME[set], c: 'go' }) : ''}</div>`; };
  return `<section class="box"><div class="face">${img(heros(MARCHAND), 3)}<div><p>« Ça ne se forge pas, ça se paie. »</p><p>Tu as <b class="or">${nb(S.or)} or</b>. Nouvel arrivage dans <b data-arrivage></b>.</p></div></div><p class="soft">Bats un boss pour voir arriver l'arme de sa panoplie.</p></section>
    <div class="two">${types.map((type) => `<section class="box"><h2>${ARMES_TYPES[type].n}s</h2><p class="soft">${maj(porteursDe(type))}</p>${sets.map((set) => article(type, set)).join('')}</section>`).join('')}</div>`;
}
/* Les plans d'un donjon : ceux du boss, ceux des monstres et le renforcement, trouvés ou non. */
const nbPlans = (d) => { const total = SETS[d + 1].slots.length + SETS[GRANDES + d].slots.length + 1; return { total, trouves: total - plansManquants(d).length - petitsManquants(d).length - (S.plansPlus[d] ? 0 : 1) }; };
function plansDonjon(d, butin) {
  const n = nbPlans(d), p = chancePlan(d, butin), carte = (ok, dessin, nom) => `<div class="plan ${ok ? 'la' : ''}">${dessin}<span>${nom}</span><small>${ok ? 'trouvé' : 'à trouver'}</small></div>`;
  const groupe = (set, qui, c) => { const m = manquants(set).length; return `<p><b>Panoplie ${SETS[set].n}</b>, ${qui}<small class="soft">${m ? `${connus(set)} sur ${SETS[set].slots.length}, ${pct1(c)} de chance d'un nouveau plan par victoire` : 'complète'}</small></p><div class="plansdj">${SETS[set].slots.map((k) => carte(S.plans[set + '-' + k], icone(k, set, 2.5), SLOTS[k].n)).join('')}</div>`; };
  return `<div class="pile plansd"><h3>Plans : ${n.trouves} trouvés sur ${n.total}</h3>${groupe(d + 1, 'sur le boss', p)}${groupe(GRANDES + d, 'sur les monstres', p * PART_PETITE)}<p class="${S.plansPlus[d] ? 'ok' : ''}">Plan de renforcement : ${S.plansPlus[d] ? 'trouvé' : `à trouver, ${pct1(p / 3)} par victoire`}</p></div>`;
}
/* Le monstre d'un donjon devant la couleur de son décor. */
const vignette = (d, boss) => `<span class="tuile" style="background:${DECORS[DONJONS[d].mob][3]}">${img(spriteMonstre(DONJONS[d].mob, { boss }), boss ? 1.5 : 2)}</span>`;
const niveauChance = (x) => (x >= 0.8 ? 'ok' : x >= 0.4 ? 'or' : 'no');
const inconnu = (n) => `<span class="soft">inconnu (${nb(n)} à tuer)</span>`;
const infosMonstre = (d) => {
  const D = DONJONS[d], f = palier(d, 'faible'), b = palier(d, 'boss'), reste = (id) => PALIERS.find((p) => p.id === id).n - S.codex[d];
  const info = (nom, v) => `<div><small class="soft">${nom}</small>${v}</div>`;
  return `<div class="infos">${info('Les monstres craignent', f ? stEl(D.faible) : inconnu(reste('faible')))}${info('Le boss craint', b ? stEl(D.faibleBoss) : inconnu(reste('boss')))}${info('Ils résistent à', b ? (D.resiste ? stEl(D.resiste) : '<b>rien</b>') : inconnu(reste('boss')))}${info('Ils attaquent en', stEl(D.att))}</div>`;
};
const OMBRE = Object.fromEntries(Object.keys(PAL).map((k) => [k, '#0c2a2e']));
const MARCHAND = { cheveux: '#8b8f9c', habit: ['#7b4a8c', '#4f2d63'], barbe: 1, sansArme: 1 };
const chance = (p) => p.toLocaleString('fr-FR', { maximumFractionDigits: p < 1 ? 2 : p < 10 ? 1 : 0 }) + ' %';
const pastille = (k) => img(spriteMat(k), 3);
/* Une ligne par matériau possédé ou en vente : ce qu'on en a, puis vendre et acheter. */
const lignesMats = () => Object.keys(PRIX).filter((k) => stock(k) || enVente(k)).map((k) => {
  const a = stock(k), n = lot === 'tout' ? a : Math.min(lot, a), prix = lotAchat * PRIX[k], note = [matRare(k) && 'Rare', !enVente(k) && 'pas en vente'].filter(Boolean).join(', ');
  return `<div class="li mat">${pastille(k)}<div><b>${maj(nomRes(k))}</b>${note ? `<small class="soft">${maj(note)}</small>` : ''}</div><span class="qte"><b>${nb(a)}</b> <span class="soft">en stock</span></span>${bt('vendre:' + k, n ? `Vendre ${nb(n)}<small>+${nb(n * prixVente(k))} or</small>` : 'Vendre<small>aucun en stock</small>', { off: !n })}${enVente(k) ? bt('acheter:' + k, `Acheter ${lotAchat}<small>${nb(prix)} or${S.or < prix ? `<br>il manque ${nb(prix - S.or)}` : ''}</small>`, { off: S.or < prix }) : ''}</div>`;
}).join('');
/* La dernière vente ou fonte, à annuler. */
function annulable() {
  const r = S.rachat; if (!r) return '';
  return `<div class="box annule"><p>Dernière ${r.fonte ? 'fonte' : 'vente'} : ${cessionTxt(r)}${manqueTxt(r.gain, 'Pour annuler, il manque')}</p>${bt('racheter', `Annuler<small>rendre ${coutTxt(r.gain)}</small>`, { off: !peutPayer(r.gain) })}</div>`;
}
/* « tout » ne vaut que pour la vente : l'achat garde le dernier nombre choisi, écrit sur chaque bouton. */
const choixLot = () => `<div><div class="row lots"><b>Quantité</b>${['1', '10', '100', 'tout'].map((n) => bt('lot:' + n, n, { on: String(lot) === n })).join('')}</div>${lot === 'tout' ? `<p class="soft sous">Tu vends tout, tu achètes ${lotAchat === 1 ? "à l'unité" : 'par ' + lotAchat}.</p>` : ''}</div>`;
const stEl = (e) => `<b class="stat" style="color:${STATS[e].c}">${icoSt(e)} ${STATS[e].n.toLowerCase()}</b>`;
let pas = 1;

/* Le conseil du moment : ce qu'il faut faire, et l'onglet où le faire (« onglet:détail »). */
const conseilVers = (t, vers, b) => ({ t, vers, b });
const aPoser = () => `Il te reste ${pl(DONJONS.length - nbPoincons(), 'poinçon')} à poser.`;
function conseil() {
  const type = def(0).arme, sansArme = !S.heros[0].gear.arme && !libres('arme').some((o) => peutPorter(0, o));
  if (!S.victoires[0] && !S.exp.length && sansArme && ARMES_TYPES[type].forge) {
    if (S.file.some((f) => f.slot === 'arme')) { /* déjà sur l'enclume */ } else if (peutPayer(coutForge(0, 'arme'))) return conseilVers(`Commence ici : forge ${type === 'marteau' ? 'un marteau' : 'une arme'} de l'apprenti pour ${def(0).n}, les rats craignent le feu.`, 'forge:' + type, 'Voir la forge');
  }
  const nu = S.heros.findIndex((x, h) => !x.gear.arme && !ARMES_TYPES[def(h).arme].forge && !libres('arme').some((o) => peutPorter(h, o)));
  if (nu >= 0 && S.or >= PRIX_ARME[0]) return conseilVers(`${def(nu).n} n'a pas d'arme\u00a0: achète-lui ${def(nu).arme === 'arc' ? 'un arc' : 'un bâton'} chez le marchand.`, 'magasin:marchand', 'Voir le marchand');
  if (commandesOuvertes() && S.commandes.liste.some((c) => piecesCommande(c).length)) return conseilVers(S.bilan.livrees ? 'Une commande est prête. Livre-la, touche ta récompense.' : 'La guilde passe commande. Forge la pièce, livre-la, touche ta récompense.', 'forge:commandes', 'Voir la commande');
  if (!am('bureau') && S.victoires[0] && peutPayer(AMELIOS.bureau.cout(0))) return conseilVers('Tu peux ouvrir le bureau de recrutement.', 'guilde', 'Voir la guilde');
  if (am('bureau') && !S.victoires[DONJONS.length - 1] && S.heros.length < lits() && S.recrues.liste.some((c) => S.or >= prixCandidat(c))) return conseilVers('Un lit est libre et tu peux payer une recrue.', 'guilde', 'Voir la guilde');
  const eleve = S.heros.findIndex((_, h) => compAChoisir(h)); if (eleve >= 0) return conseilVers(`${def(eleve).n} peut apprendre une compétence.`, `heros:${eleve}:comp`, 'Choisir');
  const pts = S.heros.findIndex((h) => h.pts); if (pts >= 0) return conseilVers(`${def(pts).n} a des points de caractéristiques à répartir.`, 'heros:' + pts, 'Voir ' + def(pts).n);
  if (!S.exp.length) return conseilVers(S.victoires[0] || !S.file.length ? "Personne n'est en donjon. Envoie une équipe." : "Quand ta pièce est prête, envoie ton équipe contre les rats.", 'donjons', 'Voir les donjons');
  if (!S.file.length && S.heros.some((h) => Object.keys(SLOTS).some((s) => !h.gear[s] && forgeable(0, s))) && S.metal.fer >= 8) return conseilVers("L'enclume est libre et il manque des pièces à tes aventuriers.", 'forge', 'Voir la forge');
  const rdv = conseilsRendezVous()[0]; if (rdv) return conseilVers(rdv.texte, `${rdv.onglet}:${rdv.quoi}`, { visiteur: 'Voir la forge', voie: 'Voir les voies', echo: "Voir l'écho" }[rdv.quoi]);
  if (S.victoires[DONJONS.length - 1]) return maitreGuilde() ? conseilVers('Tes seize poinçons sont posés. Te voilà Maître de la guilde.', 'guilde', 'Voir la guilde') : conseilVers(`${aPoser()} Prochain : ${min1(DONJONS[prochainPoincon()].n)}.`, 'donjons:' + prochainPoincon(), 'Voir le donjon');
  /* Une nouveauté se signale jusqu'à la première fois qu'on s'en sert. */
  if (faconsOuvertes() && ![...Object.values(S.objets), ...S.file].some((o) => o.facon) && S.ouvert < FACONS_DES + 3) return conseilVers("Nouveau à l'enclume : les façons. Choisis ce que ta pièce gagne, et ce qu'elle perd.", 'forge', 'Voir la forge');
  if (commandesOuvertes() && !S.bilan.livrees && S.commandes.liste.length) return conseilVers('La guilde passe commande. Forge la pièce, livre-la, touche ta récompense.', 'forge:commandes', 'Voir les commandes');
  const m4 = S.menace.findIndex((m, d) => m >= MENACE_MAX && !S.poincons[d]); if (m4 >= 0 && !nbPoincons()) return conseilVers(`Menace ${MENACE_MAX} ouverte. Une victoire y pose ton poinçon.`, 'donjons:' + m4, 'Voir le donjon');
  if (!am('etabli') && faconsOuvertes() && peutPayer(AMELIOS.etabli.cout(0))) return conseilVers("Améliore l'établi : ta file s'allonge et la forge lente s'ouvre.", 'forge:atelier', "Voir l'atelier");
  const k = Object.keys(AMELIOS).find((x) => am(x) < AMELIOS[x].max && peutPayer(AMELIOS[x].cout(am(x)))); if (k) return conseilVers(`Tu peux payer une amélioration : ${AMELIOS[k].n.toLowerCase()}.`, AMELIOS[k].g, 'Voir la ' + AMELIOS[k].g);
  if (lenteOuverte() && !S.file.length) return conseilVers('Tu pars ? Choisis la forge lente : plus longue, mais de meilleures chances de belle qualité.', 'forge', 'Voir la forge');
  return conseilVers(`Objectif : vaincre ${DONJONS[S.ouvert - 1].boss}, dans ${min1(DONJONS[S.ouvert - 1].n)}.`, 'donjons', 'Voir les donjons');
}
/* Les premiers pas : une consigne à la fois, et le bouton à toucher mis en valeur. cible : ce bouton, absent quand il n'y a qu'à attendre. fixe : il est toujours à l'écran. */
function guide() {
  const n = etapeTuto(); if (!n || n > TUTO) return null;
  const pas = (onglet, t, cible, o = {}) => ({ n, onglet, t, cible, ...o }), bonne = forgeable(choix.set, choix.slot) && peutPayer(coutForge(choix.set, choix.slot)), f = S.file[0];
  /* Seul, un débutant perd presque toujours : on complète l'équipe avant de l'envoyer. */
  const absent = S.heros.findIndex((_, h) => !enRoute(h) && !S.equipe.includes(h)), envoyer = (t) => (absent < 0 || S.equipe.length >= EQUIPE_MAX ? pas('donjons', t, 'partir:1', { fixe: 1 }) : pas('donjons', `À plusieurs, on revient vivant. Ajoute ${def(absent).n} à l'équipe.`, 'eq:' + absent));
  if (n === 1) return bonne ? pas('forge', choix.slot === 'arme' && choix.type === def(0).arme ? `Touche « Forger » : ${choix.type === 'marteau' ? 'ce marteau' : 'cette arme'} est pour ${def(0).n}.` : 'Touche « Forger » pour lancer cette pièce.', 'forger', { fixe: 1 }) : pas('forge', "Choisis une pièce de l'apprenti dans le carnet.", 'plan:0:arme');
  if (n === 2) return pas('forge', `${nomFile(f)} : le fer chauffe. La pièce ira toute seule à un aventurier qui n'en a pas.`);
  if (n === 3) return envoyer('Ta pièce est prête. Envoie ton équipe chasser les rats.');
  if (n === 4) return pas('donjons', `Le combat se joue tout seul : ${SALLES - 1} salles, puis le boss. Ton équipe revient avec du butin.`);
  if (n === 5) {
    const slot = ['armure', 'heaume', 'bottes', 'anneau', 'arme'].find((s) => forgeable(0, s) && peutPayer(coutForge(0, s)) && S.heros.some((h) => !h.gear[s]));
    if (choix.slot !== 'arme' && bonne) return pas('forge', 'Touche « Forger ». Mieux tes aventuriers sont équipés, plus ils vont loin.', 'forger', { fixe: 1 });
    return slot ? pas('forge', `Ton équipe a rapporté du fer. Forge une autre pièce : choisis ${{ armure: "l'armure", heaume: 'le heaume', bottes: 'les bottes', anneau: "l'anneau", arme: "l'arme" }[slot]} dans le carnet.`, `plan:0:${slot}`) : S.exp.length ? pas('donjons', "Il te manque du fer pour forger. Ton équipe en rapporte à chaque retour.") : envoyer('Il te manque du fer pour forger. Renvoie ton équipe en chercher.');
  }
  const h = S.heros.findIndex((x) => x.pts); if (h >= 0) return pas('heros', `${def(h).n} passe niveau ${S.heros[h].niv} et gagne des points. Place-les : son élément favori est un bon choix (${STATS[def(h).el].n.toLowerCase()}).`, fiche === h ? '#points' : 'fiche:' + h, { h });
  return S.exp.length ? pas('donjons', "Chaque combat donne de l'expérience. Au prochain niveau, tu auras des points à placer. En attendant, tu peux forger.") : envoyer("Chaque combat donne de l'expérience. Renvoie ton équipe : elle repartira toute seule.");
}
const cibleGuide = (G) => G && G.cible && (G.onglet !== onglet ? $('tabs').querySelector(`[data-a="onglet:${G.onglet}"]`) : G.onglet === 'forge' && voletF !== 'forger' ? parCle('voletf:forger', $('view')) : parCle(G.cible, $('view')));
/* Sur un écran très bas, même la barre du bas peut être hors de vue. */
const enVue = (G) => G.fixe && innerHeight > 560;
const ALLER = { forge: 'Voir la forge', donjons: 'Voir le donjon', heros: "Voir l'aventurier" };
function bandeauGuide(G) {
  const la = G.onglet === onglet && (onglet !== 'forge' || voletF === 'forger'), bouton = !la ? bt('guide', ALLER[G.onglet]) : G.cible && !enVue(G) ? bt('guide', 'Me montrer') : '';
  return `<div class="etape"><b>Premiers pas, ${G.n} sur ${TUTO}</b>${crans(G.n, TUTO)}${bt('passer', 'Passer')}</div>${img(sprite(FORGERON), 2)}<span>${G.t}</span>${bouton}`;
}
let etapeDite = 0;
/* L'essentiel, relu à la fin des premiers pas et dans les paramètres. */
const essentiel = () => `<div class="pile">${[
  ['enclume', 'Forge', "Une pièce neuve va à un aventurier qui n'en a pas. Pour remplacer une ancienne, ouvre Aventuriers et touche « Équiper vite »."],
  ['donjon', 'Donjons', "Chaque monstre craint un élément : la fiche du donjon le montre. Bats le boss pour ouvrir le donjon suivant et trouver des plans."],
  ['banniere', 'Guilde', "Le bureau de recrutement fait venir de nouveaux aventuriers. À trois, l'équipe va plus loin."],
  ['comptoir', 'Magasin', "Vends ce qui ne sert plus. Les arcs et les bâtons ne se forgent pas, ils s'achètent ici."],
].map(([i, n, t]) => `<div class="face">${img(spriteIcone(i), 2.5)}<p><b>${n}</b><br>${t}</p></div>`).join('')}<p class="soft">Page fermée, ta forge finit sa file et tes équipes enchaînent les voyages pendant ${ENCHAINE_MAX / HEURE}\u00a0h.</p></div>`;
const finTuto = () => { S.tuto = 0; afficher(); ouvrir(`<h2>Tu connais le métier</h2><p>Forger, envoyer, récolter, forger mieux : tout le jeu tient là-dedans.</p>${essentiel()}<p>En haut de l'écran, le vieux forgeron te dira toujours quoi faire ensuite.</p><div class="bas pile">${bt('fermer', 'Au travail', { c: 'go' })}</div>`); };
/* Dans la forge, un conseil sans précision mène au volet Forger. */
const VOLETSF = { commandes: 'commandes', visiteur: 'visiteur', voie: 'atelier', atelier: 'atelier' };
const dejaLa = (vers) => { const [k, x, y] = vers.split(':'); if (k === 'forge' && (VOLETSF[x] || 'forger') !== voletF) return false; return onglet === k && !y && (!x || (x === 'echo' ? !!echoIci() : !!VOLETSF[x]) || (k === 'heros' ? fiche === +x : k === 'donjons' ? S.sel === +x : k === 'magasin' ? volet === x : !choix.set && choix.slot === 'arme' && choix.type === x)); };

/* ---------- Focus et défilement d'un redessin à l'autre ---------- */
const CIBLES = '[data-a],select,summary';
const cleDe = (e) => (!e || !e.dataset ? '' : e.dataset.a || (e.tagName === 'SUMMARY' ? `#${e.parentNode.id}>summary` : e.id ? '#' + e.id : ''));
const parCle = (k, dans) => dans.querySelector(k[0] === '#' ? k : `[data-a="${k}"]`);
const memoFocus = (dans) => { const a = document.activeElement, c = cleDe(a); if (!c || !dans.contains(a)) return null; const l = [...dans.querySelectorAll(CIBLES)].map(cleDe); return { c, l, i: l.indexOf(c) }; };
/* Rend le focus au même élément, sinon au suivant du même genre, sinon à un voisin. */
function rendreFocus(m, dans) {
  if (!m) return; const genre = (k) => k.split(':')[0], apres = m.l.slice(m.i + 1), avant = m.l.slice(0, Math.max(0, m.i)).reverse(), pareil = (k) => genre(k) === genre(m.c);
  for (const k of [m.c, ...apres.filter(pareil), ...avant.filter(pareil), ...avant, ...apres]) { const b = k && parCle(k, dans); if (b && !b.disabled && b.getClientRects().length) { b.focus({ preventScroll: !!touche || k === m.c || !pareil(k) }); return; } }
}
/* Ce que le joueur regarde reste à la même hauteur, même si un bloc change de taille plus haut. */
/* touche : le bouton que le doigt vient de toucher, et sa hauteur. C'est lui d'abord qui ne doit pas bouger ; s'il disparaît, ce qui était juste au-dessus. */
let touche = null;
const memoPlace = () => (touche ? [touche, ...[...$('view').querySelectorAll(CIBLES)].map((e) => [cleDe(e), e.getBoundingClientRect()]).filter(([k, r]) => k && r.height && r.top < touche[1]).map(([k, r]) => [k, r.top]).reverse()] : scrollY < 1 ? [] : [...$('view').querySelectorAll(CIBLES)].map((e) => [cleDe(e), e.getBoundingClientRect()]).filter(([k, r]) => k && r.height && r.top >= document.querySelector('header').getBoundingClientRect().bottom && r.top < innerHeight).map(([k, r]) => [k, r.top]));
function rendrePlace(l) { for (const [k, y] of l) { const e = parCle(k, $('view')); if (e && e.getClientRects().length) { const saut = e.getBoundingClientRect().top - y; if (Math.abs(saut) > 1) scrollBy(0, saut); return; } } }
const haut = () => { if (scrollY) scrollTo(0, 0); };

/* ---------- Messages brefs et journal ---------- */
const toast = $('toast'); let finToast = 0, dit = false;
/* Une fenêtre ouverte cache le reste de la page : le message s'y installe. */
const placerToast = () => { const ou = dlg.open ? dlg : document.body; if (toast.parentNode !== ou) ou.append(toast); };
const effacerToast = () => { toast.classList.remove('la'); $('defaire').hidden = true; $('dire').textContent = ''; };
/* Au doigt, le survol et le focus restent sur le dernier bouton touché : seuls une souris ou un focus au clavier retiennent le message. */
const survol = matchMedia('(hover:hover)');
function cacherToast() { if (toast.querySelector(':focus-visible') || (survol.matches && toast.matches(':hover'))) { finToast = setTimeout(cacherToast, 1500); return; } effacerToast(); }
function dire(t, annuler = false) { placerToast(); $('dire').textContent = t; $('defaire').hidden = !annuler; toast.classList.add('la'); dit = true; clearTimeout(finToast); finToast = setTimeout(cacherToast, 4000 + t.length * 40); }
let lu = [];
/* Le journal se lit dans les paramètres. Un lecteur d'écran entend les nouvelles lignes, sauf si le message bref vient de les dire. */
function journal() {
  const l = S.journal; let k = 0; while (k < l.length && !l.slice(k).every((x, i) => x === lu[i])) k++;
  if (k && lu.length && !dit) $('annonce').textContent = l.slice(0, Math.min(k, 3)).reverse().join(' '); dit = false; lu = [...l];
  const ul = $('jl'); if (ul && ul.textContent !== l.join('')) { ul.textContent = ''; l.forEach((x) => { const li = document.createElement('li'); li.textContent = x; ul.append(li); }); }
}
function parametres() {
  ouvrir(`<h2>Paramètres</h2><section><h3>Journal</h3><ul id="jl" tabindex="0" aria-label="Journal"></ul></section>
    <section><h3>Ma partie</h3><div class="g2">${bt('compte', '', { id: 'compte' })}${bt('exporter', 'Exporter ma partie')}${bt('importer', 'Importer une partie')}${bt('reset', 'Recommencer')}</div></section>
    <section><h3>Le jeu</h3><div class="g2">${bt('essentiel', 'Comment jouer')}${bt('avis', 'Donner mon avis')}</div></section>${bt('fermer', 'Fermer', { c: 'go' })}`); journal(); peindre();
}
/* Le dernier retour, gardé en haut de Donjons : pourquoi l'équipe est tombée, et le boss qu'elle vient de découvrir. Renvoie la version brève. */
const decouverte = (x, l = x.rencontre ? [x.d] : []) => l.map((d) => { const M = mecaConnues(d); return `<p class="ok">${M.l.map((y) => icoMeca(y, 2)).join('')} Boss découvert : ${M.n}. ${M.phrase}</p>`; }).join('');
const aidesTxt = (a = {}) => { const l = Object.entries(a).filter(([, n]) => n); return l.length ? ` Pour ton enclume\u00a0: ${l.map(([k, n]) => `${n} ${AIDES[k].n}`).join(', ')}.` : ''; };
function retenirRetour(x) {
  const g = Object.entries(x.gains), D = DONJONS[x.d], butin = `${coutTxt(Object.fromEntries(g.slice(0, 3))) || 'Pas de butin'}${g.length > 3 ? ` et ${pl(g.length - 3, 'autre')}` : ''}.`;
  const nom = x.echo ? `Écho, ${min1(D.n)}, degré ${x.echo.deg + 1}` : D.n, aides = aidesTxt(x.aides);
  const t = x.cause ? `${nom}. ${x.cause.texte}` : `${nom}, ${x.gagne ? 'victoire' : `équipe tombée ${salleTxt(x.d, x.salle)}`}.`;
  dernierRetour = `<div class="retour"><p class="soft">Dernier retour : ${t} ${x.cause ? 'Butin : ' : ''}${butin}${aides}</p>${decouverte(x)}</div>`;
  return `${t}${x.cause ? '' : ` ${butin}${aides}`}${x.rencontre ? ` Boss découvert : ${mecaConnues(x.d).n}.` : ''}`;
}
/* Ce que le temps vient d'apporter. Une équipe qui enchaîne ne prévient que si elle trouve un plan : son butin s'affiche dans Donjons. */
const reposTxt = () => `Après ${ENCHAINE_MAX / HEURE} h sans nouvelles de toi, tes équipes n'enchaînent plus : renvoie-les en donjon.`;
function annoncer(R) {
  const x = R.retour, l = [...R.dit];
  if (x) { const t = retenirRetour(x); if (!x.boucle || x.rencontre || R.recits.length || R.poincons.length) l.push(t); }
  l.push(...R.recits.filter((y) => y.quoi === 'victoire').map((y) => y.texte), ...R.poincons.map((d) => `Ton poinçon est posé : ${min1(DONJONS[d].n)}.`));
  if (R.plans.length) l.push(`Plan trouvé : ${R.plans.join(', ')}.`);
  if (R.repos) l.push(reposTxt());
  if (l.length) dire(l.slice(-3).join(' '));
}

function afficher() {
  sauver(); plusTard = false; const foc = dlg.open ? null : memoFocus(document), place = onglet === vuOnglet ? memoPlace() : [], c = conseil(), G = guide(); vuOnglet = onglet; document.documentElement.dataset.onglet = onglet;
  const res = (k, v, nom) => `<span title="${nb(v)} ${nom}">${icoRes(k)} <b>${nbBarre(v, k)}</b><span class="nomres"> ${nom}</span></span>`;
  $('res').innerHTML = res('or', S.or, 'or') + MK.filter((m, i) => i <= am('foyer') || S.metal[m]).map((m) => res(m, S.metal[m], m)).join('') + (S.essence ? res('essence', S.essence, 'essence') : '');
  /* Pendant les premiers pas, un seul point orange : celui de la consigne. */
  const voir = G ? { [G.onglet]: !!G.cible } : aVoir(); $('tabs').innerHTML = Object.entries(ONGLETS).map(([k, n]) => `<button data-a="onglet:${k}" ${onglet === k ? 'aria-current="page"' : ''}>${img(iconeOnglet(k), 2)}<span>${n}</span>${voir[k] ? '<i class="point"></i><span class="lecteur">, à voir</span>' : ''}</button>`).join('');
  if (onglet === 'codex') $('codex').setAttribute('aria-current', 'page'); else $('codex').removeAttribute('aria-current');
  ambiance(); $('hud').innerHTML = onglet === 'donjons' ? hud() : onglet === 'forge' ? hudForge() : ''; $('scene').setAttribute('aria-label', SCENES_TXT[onglet]);
  $('hint').classList.toggle('tuto', !!G); $('hint').innerHTML = G ? bandeauGuide(G) : `${img(sprite(FORGERON), 2)}<span>${c.t}</span>${dejaLa(c.vers) ? '' : bt('aller:' + c.vers, c.b)}`; const rayon = () => $('view').querySelector('.rayon'), y = rayon() ? rayon().scrollTop : 0; $('view').innerHTML = ECRANS[onglet](); if (rayon()) rayon().scrollTop = y; journal();
  { const x = cibleGuide(G); if (x) x.classList.add('guide'); if (G && G.n !== etapeDite) $('annonce').textContent = G.t; etapeDite = G ? G.n : 0; }
  rendrePlace(place); rendreFocus(foc, document); touche = null; vivant();
}
let vuOnglet = '', plusTard = false;
const iconeOnglet = (k) => (k === 'heros' ? spriteObjet('heaume', 1) : spriteIcone({ forge: 'enclume', magasin: 'comptoir', donjons: 'donjon', guilde: 'banniere' }[k]));
/* Les onglets où quelque chose attend le joueur. */
const aVoir = () => ({
  forge: !S.file.length || !!S.evt.cle || voiesAChoisir('forge').length > 0 || (commandesOuvertes() && S.commandes.liste.some((c) => piecesCommande(c).length)), donjons: S.exp.length < expMax() && S.heros.some((_, h) => !enRoute(h)),
  heros: S.heros.some((x, h) => x.pts || compAChoisir(h)), guilde: voiesAChoisir('guilde').length > 0 || Object.keys(AMELIOS).some((k) => AMELIOS[k].g === 'guilde' && am(k) < AMELIOS[k].max && peutPayer(AMELIOS[k].cout(am(k)))),
});
const SCENES_TXT = {
  forge: "Ta forge : le foyer, ton forgeron à l'enclume et l'établi", magasin: 'Le magasin : tes plus belles pièces libres et tes matériaux sur les étagères, et le marchand à son comptoir',
  donjons: "Le donjon : ton équipe face aux monstres", heros: "La cour d'entraînement : tes aventuriers", codex: 'La bibliothèque : les portraits des monstres rencontrés', guilde: 'La grande salle de la guilde',
};
/* Chaque lieu a ses couleurs, écrites dans style.css. Un donjon prend celles de son décor. */
const melange = (a, b, p) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p).toString(16).padStart(2, '0')).join('');
function ambiance() {
  const st = document.documentElement.style, e = voyageVu(), [, a, b, c, , bord] = DECORS[DONJONS[e ? e.d : donjonVu()].mob], v = { bg: melange(a, '#000000', 0.2), deep: melange(a, '#000000', 0.5), panel: melange(b, c, 0.25), in: melange(a, b, 0.6), line: melange(bord, '#ffffff', 0.2), soft: melange(bord, '#ffffff', 0.74) };
  Object.entries(v).forEach(([k, x]) => { if (onglet === 'donjons') st.setProperty('--' + k, x); else st.removeProperty('--' + k); });
}
/* L'expédition montrée en grand : celle que le joueur a touchée, sinon la première. « prep » montre le départ. */
const voyageVu = () => (vueScene === 'prep' ? null : S.exp.find((e) => e.equipe[0] === vueScene) || S.exp[0] || null);
function hud() {
  const e = voyageVu(); if (!e) { const D = DONJONS[donjonVu()]; return `<div class="camps"><div class="camp"><b>${S.equipe.length ? equipeTxt(S.equipe) : 'Choisis ton équipe'}</b></div><div class="camp droite"><b>${maj(D.boss)}</b></div></div>`; }
  const h = e.equipe[0];
  return `<div class="camps"><div class="camp"><b>Équipe</b>${barre(1, 'vie').replace('<i', `<i data-vie="${h}"`)}</div><span class="salles" data-salles="${h}" aria-hidden="true">${'<i></i>'.repeat(SALLES)}</span><div class="camp droite"><b data-face="${h}"></b>${barre(1, 'no').replace('<i', `<i data-mob="${h}"`)}<div class="bande" data-bande="${h}" title="Renforts" hidden>${icoMeca({ t: 'renforts' }, 2) || 'Renforts'}${barre(1, 'or').replace('<i', `<i data-renforts="${h}"`)}</div><span class="actifs" data-actifs="${h}"></span></div></div>
    <div class="bandeau"><p><b>${nomVoyage(e)}</b><small><span data-ou="${h}"></span>, retour dans <span data-reste="${h}"></span>. Réussite${estimee(e.d)} ${pct(e.vue)}</small></p>${e.echo ? '' : bt('boucle:' + h, `Enchaîner\u00a0: ${e.boucle ? 'oui' : 'non'}`, { on: e.boucle })}</div>`;
}

/* ---------- Ce qui bouge ---------- */
/* Seulement ce qui bouge, pour ne pas gêner les clics. */
function vivant() {
  const t = Date.now(), f = S.file[0]; dessinerScene(t);
  if (f && $('fbar')) { $('fbar').style.width = f.fait / f.besoin * 100 + '%'; $('freste').textContent = duree(f.besoin - f.fait); }
  const voyageAvec = (h) => S.exp.find((x) => x.equipe[0] === +h);
  document.querySelectorAll('[data-reste]').forEach((e) => { const x = voyageAvec(e.dataset.reste); if (x) e.textContent = duree(retourPrevu(x) - t); });
  const e = onglet === 'donjons' && voyageVu(), dans = (k) => $('hud').querySelector(`[data-${k}]`), mettre = (k, txt) => { const x = dans(k); if (x && x.textContent !== txt) x.textContent = txt; };
  if (e && dans('vie')) {
    const E = etatCombat(e, t), boss = E.salle === SALLES - 1, D = DONJONS[e.d]; dans('vie').style.width = E.vie * 100 + '%'; dans('mob').style.width = E.monstres * 100 + '%';
    mettre('face', boss ? maj(D.boss) : D.nom); mettre('ou', E.vie <= 0 ? 'Équipe à terre' : `${boss ? 'Boss' : `Salle ${E.salle + 1} sur ${SALLES}`}, vie ${Math.max(1, Math.round(E.vie * 100))}\u00a0%`);
    /* La façon de combattre se montre une fois le boss découvert. Avant, on voit seulement qu'il se passe quelque chose. */
    const M = boss && mecaVoyage(e), bande = !!M && E.renforts > 0, actifs = !boss ? '' : M ? E.actifs.filter((k) => k !== 'renforts').map((k) => { const y = M.l.find((z) => z.t === k) || { t: k, n: FAMILLES[k].n }, i = icoMeca(y, 2); return `<span title="${y.n}">${i}<span class="${i ? 'nomactif' : ''}">${y.n}</span></span>`; }).join('') : E.actifs.length ? '<span title="Le boss cache son jeu">?</span>' : '';
    dans('bande').hidden = !bande; if (bande) dans('renforts').style.width = E.renforts * 100 + '%'; const A = dans('actifs'); if (A.dataset.la !== actifs) { A.dataset.la = actifs; A.innerHTML = actifs; }
    [...dans('salles').children].forEach((x, i) => { x.className = i < E.salle ? 'la' : i === E.salle ? 'ici' : ''; });
  }
  document.querySelectorAll('[data-avance]').forEach((e) => { const x = voyageAvec(e.dataset.avance); if (x) e.style.width = Math.min(100, (t - x.debut) / x.dur * 100) + '%'; });
  document.querySelectorAll('[data-commandes]').forEach((e) => { e.textContent = duree(S.commandes.fin - t); });
  document.querySelectorAll('[data-candidats]').forEach((e) => { e.textContent = duree(S.recrues.fin - t); });
  document.querySelectorAll('[data-arrivage]').forEach((e) => { e.textContent = duree(S.boutique.fin - t); });
}

/* ---------- Fenêtres ---------- */
/* Chaque fenêtre commence par un titre : il la nomme, reçoit le focus, et la fenêtre s'ouvre donc en haut. */
/* fenetre : la fonction qui dessine la fenêtre ouverte, puis ses arguments, pour la redessiner après un geste. */
let retourFocus = null, fenetre = null;
function ouvrir(h) {
  /* Le second clic d'un double clic ne doit rien dépenser dans la fenêtre qui vient de s'ouvrir. */
  if (!dlg.open) dernier = { a: '', t: performance.now() };
  if (!dlg.open) { retourFocus = memoFocus(document); if (toast.classList.contains('la')) { clearTimeout(finToast); effacerToast(); } }
  aMesurer = null; $('dc').innerHTML = h.replace('<h2>', '<h2 id="dt" tabindex="-1" autofocus>'); if (!dlg.open) dlg.showModal(); $('dt').focus({ preventScroll: true }); dlg.scrollTop = 0;
}
const confirmer = (titre, texte, action, oui, non = 'Garder') => ouvrir(`<h2>${titre}</h2>${texte}<div class="row">${bt(action, oui, { c: 'x' })}${bt('fermer', non, { c: 'go x' })}</div>`);
const fleche = (a, b) => `${a} → ${b}`;
const memeChance = (a, b) => pct(a.chance) === pct(b.chance);
/* Pour trier sans jouer de combat : la note, parade du boss comprise, réduite par les statistiques indispensables qui manquent. Même ordre que « vite ». */
const valeur = (f) => (f.brute ? f.note * f.r / f.brute : 0), gain = (c) => valeur(c.f1) - valeur(c.f0);
const reussiteTxt = (c) => {
  const est = estimee(cible()), g = gain(c), peu = Math.abs(g) < 0.001;
  return memeChance(c.f0, c.f1) ? `Réussite${est} inchangée, ${pct(c.f1.chance)}${peu ? '' : ` <b class="${g > 0 ? 'ok' : 'no'}">(un peu ${g > 0 ? 'mieux' : 'moins bien'})</b>`}` : `<b class="${c.f1.chance > c.f0.chance ? 'ok' : 'no'}">Réussite${est} ${fleche(pct(c.f0.chance), pct(c.f1.chance))}</b>`;
};
/* Mesurer la réussite joue des centaines de combats : dans une liste, chaque ligne montre d'abord le sens du changement, puis reçoit son chiffre sans bloquer l'écran. */
let aMesurer = null;
function mesurerListe(l) {
  const reste = l.map((c, i) => [c, i]); aMesurer = reste;
  const suite = () => { if (aMesurer !== reste || !dlg.open) return; const fin = performance.now() + 12; while (reste.length && performance.now() < fin) { const [c, i] = reste.shift(), e = $('dc').querySelector(`[data-mesure="${i}"]`); if (e) e.innerHTML = reussiteTxt(c); } if (reste.length) setTimeout(suite, 16); };
  suite();
}
/* Écarts d'un changement de pièce : statistiques, panoplies, puis réussite. Le signe et les mots disent tout sans la couleur. i : place dans une liste à mesurer. */
function ecartsTxt(c, i) {
  const est = estimee(cible()), manque = c.f1.seuils.filter((s) => !s.ok).map((s) => `${STATS[s.s].n.toLowerCase()} (${nb(s.v - s.a)})`), mieux = gain(c) >= 0;
  return `<div class="ln ecarts">${c.ecarts.map(({ st, v }) => `<span class="${v > 0 ? 'ok' : 'no'}">${v > 0 ? '+' : '−'}${nb(Math.abs(v))}${STATS[st].u || ''} ${STATS[st].n.toLowerCase()}</span>`).join('') || '<span class="soft">Mêmes statistiques</span>'}</div>
    ${c.panoplies.map((p) => `<small>Panoplie ${SETS[p.set].n} : ${fleche(p.avant, p.apres)} pièce${p.apres > 1 ? 's' : ''}, bonus ${p.apres > p.avant ? (p.avant > 1 ? 'augmenté' : 'gagné') : p.apres > 1 ? 'réduit' : 'perdu'}</small>`).join('')}
    <p><span data-mesure="${i}"><b class="${mieux ? 'ok' : 'no'}">Réussite${est} en ${mieux ? 'hausse' : 'baisse'}</b></span><small class="soft">Force${est} ${fleche(nb(c.f0.r * 100), nb(c.f1.r * 100))}${manque.length ? `. Il manque encore : ${manque.join(', ')}` : ''}</small></p>`;
}
const pourQui = (h) => { const l = equipeDe(h).filter((x) => x !== h); return `Réussite calculée pour ${dansLieu(cible())}, ${l.length ? 'avec ' + equipeTxt(l) : 'sans équipier'}.`; };
/* Retremper, renforcer, sublimer, éveiller : les mêmes gestes, que la pièce soit portée ou libre. */
function ameliorations(o) {
  const c = o.plus < plusMax() && coutPlus(o), cr = coutRetrempe(o);
  return `<div class="box"><p class="soft">Retremper : tu choisis la ligne, sa nouvelle valeur est tirée au sort dans la fourchette de la qualité, ${voie('reprise') === 'trempe' ? 'et le meilleur des deux jets est gardé' : 'en mieux ou en pire'}. L'essence vient des pièces fondues.</p>
    ${Object.keys(o.jets).map((st) => `<div class="row li"><span class="x">${stTxt(st, valeurLigne(o, st))} <small class="soft">de ${nb(valeurLigne(o, st, QUALITES[o.q].jets[0]))} à ${nb(valeurLigne(o, st, QUALITES[o.q].jets[1]))}</small></span>${bt(`retremper:${o.id}:${st}`, `Retremper<small>${coutTxt(cr)}</small>`, { off: !peutPayer(cr) })}</div>`).join('')}${manqueTxt(cr)}</div>
    <div class="box">${c ? `<p class="soft">Renforcer ajoute ${Math.round(PLUS_EFFET * 100)} % à toutes les lignes, à coup sûr.</p>${bt('plus:' + o.id, `Renforcer à +${o.plus + 1}<small>${coutTxt(c)}</small>`, { c: 'go', off: !peutPayer(c) })}${manqueTxt(c)}` : '<p>Renforcée au maximum. Il faut un nouveau plan de renforcement, gardé par les boss.</p>'}</div>
    <div class="box">${coutSublime(o) ? `<p class="soft">Sublimer monte la qualité d'un cran et relance toutes les lignes.</p>${bt('sublimer:' + o.id, `Sublimer en ${QUALITES[o.q + 1].n}<small>${coutTxt(coutSublime(o))} (tu en as ${nb(stock(M.etoile))})</small>`, { off: !peutPayer(coutSublime(o)) })}` : ''}${o.eveil ? `<b class="or">Pièce éveillée, +${Math.round((EVEIL - 1) * 100)} % partout</b>` : bt('eveiller:' + o.id, `Éveiller, +${Math.round((EVEIL - 1) * 100)} % partout<small>${coutTxt(coutEveil(o))} (tu en as ${nb(stock(M.coeur))})</small>`, { off: !peutPayer(coutEveil(o)) })}</div>`;
}
const enTete = (o) => `<div class="face">${icone(o.slot, o.set, 3, o.type, o)}<div><b>${nomObjet(o)}</b>${lignesObjet(o)}<small>${qualiteTxt(o)}</small></div></div>`;
function fenetrePiece(id) {
  const o = S.objets[id]; ouvrir(`<h2>Améliorer</h2>${enTete(o)}${ameliorations(o)}${bt('fermer', 'Fermer')}`); fenetre = [fenetrePiece, id];
}
function fenetreObjet(h, slot, vue = 'changer', tout = false) {
  const o = S.objets[S.heros[h].gear[slot]], d = cible(), m = cibleM(); if (!o) vue = 'changer';
  const L = vue === 'changer' ? libres(slot, h).filter((x) => peutPorter(h, x)).map((x) => ({ x, c: comparer(h, slot, x, d, m) })).sort((a, b) => valeur(b.c.f1) - valeur(a.c.f1)) : [], vues = tout ? L : L.slice(0, 12);
  const dehors = Object.values(S.objets).filter((x) => x.slot === slot && peutPorter(h, x) && porteur(x.id) < 0 && !disponible(x, h));
  const changer = () => `<p class="soft">${pourQui(h)}</p>${o ? `<div class="row"><p class="x">Porte en ce moment : <b>${nomObjet(o)}</b></p>${bt(`retirer:${h}:${slot}`, 'Retirer')}</div>` : "<p>Rien d'équipé.</p>"}
    ${vues.map(({ x, c: e }, i) => `<div class="li obj">${icone(slot, x.set, 2.5, x.type, x)}<div><b>${nomObjet(x)}</b><small>${qualiteTxt(x)}</small>${ecartsTxt(e, i)}</div>${bt(`mettre:${h}:${x.id}`, 'Équiper')}</div>`).join('') || `<p>Aucune autre pièce libre${slot === 'arme' ? ` parmi ${ARMES_TYPES[def(h).arme].pluriel.replace('des', 'les')}` : ''}.</p>`}
    ${dehors.length ? `<p class="soft">En route avec une autre équipe : ${dehors.slice(0, 3).map((x) => `${nomObjet(x)}, revient dans ${duree(retourPrevu(voyageDe(x.id)) - S.t)}`).join(' ; ')}${dehors.length > 3 ? ` ; et ${pl(dehors.length - 3, 'autre')}` : ''}.</p>` : ''}
    ${!tout && L.length > 12 ? bt('toutvoir', `Voir la suite<small>${pl(L.length - 12, 'autre')}, moins utiles ici</small>`) : ''}${slot === 'arme' && !ARMES_TYPES[def(h).arme].forge ? bt('aller:magasin:marchand', 'Voir le marchand') : ''}`;
  ouvrir(`<h2>${nomPiece(slot, def(h).arme)} ${de(def(h).n)}</h2>${o ? `${enTete(o)}<div class="g2">${bt('vue:changer', 'Changer', { on: vue === 'changer' })}${bt('vue:ameliorer', 'Améliorer', { on: vue === 'ameliorer' })}</div>` : ''}
    ${vue === 'changer' ? changer() : ameliorations(o)}${bt('fermer', 'Fermer')}`);
  fenetre = [fenetreObjet, h, slot, vue, tout]; mesurerListe(vues.map((x) => x.c));
}
/* Les options d'une compétence. Le premier choix est gratuit, en changer se paie. */
function fenetreComp(h, rang) {
  const p = optionsComp(h, cible(), cibleM(), rang)[rang], est = estimee(cible()), sens = (o) => (pct(o.avant) === pct(o.apres) ? `Réussite${est} inchangée, ${pct(o.apres)}${Math.abs(o.force) >= 0.005 ? `. Force de l'équipe\u00a0: environ ${o.force > 0 ? '+' : ''}${(o.force * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}\u00a0%` : ''}` : `<b class="${o.apres > o.avant ? 'ok' : 'no'}">Réussite${est} ${fleche(pct(o.avant), pct(o.apres))}</b>`);
  ouvrir(`<h2>Compétence ${de(def(h).n)}</h2><p>${p.choix ? `En changer coûte <b class="or">${nb(p.cout.or)} or</b>.` : "Ce choix est gratuit. En changer plus tard coûtera de l'or."}</p>
    ${p.options.map((o) => `<div class="li comp"><div><b class="nom">${o.n}</b><p>${o.t}</p><small>${o.pris ? `Réussite${est} en ce moment ${pct(o.avant)}` : sens(o)}</small></div>${o.pris ? bt('', 'Choisie', { off: 1 }) : bt(`comp:${h}:${rang}:${o.cle}`, `Choisir<small>${p.cout.or ? `${nb(p.cout.or)} or` : 'gratuit'}</small>`, { c: 'go', off: !peutPayer(p.cout) })}</div>`).join('')}${manqueTxt(p.cout)}
    <p class="soft">${pourQui(h)}${enRoute(h) ? ' En donjon\u00a0: le choix compte au prochain départ.' : ''}</p>${bt('fermer', 'Fermer')}`);
}
/* Après une mise à jour qui change les boss. Lue une fois fermée : une page rechargée avant la montre encore. */
let annonceLue = null;
function fenetreAnnonce(a) {
  const h = S.heros.findIndex((_, i) => compAChoisir(i));
  ouvrir(`<h2>Les boss ont changé</h2><p>Chacun a maintenant sa façon de combattre, et certains craignent un autre élément.</p>
    ${a.boss.length ? `<div>${a.boss.map((b) => `<div class="pal plie"><span>${maj(DONJONS[b.d].boss)}</span><span class="stat">${fleche(stEl(b.avant), stEl(b.apres))}</span></div>`).join('')}</div>` : ''}
    ${a.reset ? '<p>Ta prochaine redistribution de points est offerte, pour chaque aventurier.</p>' : ''}${a.comp ? '<p>Tes aventuriers peuvent apprendre des compétences.</p>' : ''}
    <div class="row">${h >= 0 ? bt(`aller:heros:${h}:comp`, 'Choisir les compétences', { c: 'go x' }) : ''}${bt('fermer', 'Compris', { c: h >= 0 ? 'x' : 'go x' })}</div>`); annonceLue = S;
}
/* Livrer une commande : la pièce est détruite, alors on la choisit en connaissance de cause. */
let aLivrer = null;
/* vers : ce que fait le bouton, « livrer » ou la réponse à la collectionneuse. */
function fenetreLivrer(c, vers = 'livrer:', titre = 'Livrer une commande') {
  aLivrer = c; ouvrir(`<h2>${titre}</h2><div class="face">${icone(c.slot, c.set, 3, c.type)}<p><b>${nomObjet({ ...c, plus: 0 })}</b><br>${vouluTxt(c)}<br>Récompense : <b class="or">${coutTxt(c.gain)}</b></p></div><p class="soft">La pièce livrée quitte ton stock pour de bon. La moins chère est en premier.</p>
    ${piecesCommande(c).slice(0, 12).map((o) => `<div class="li obj">${icone(o.slot, o.set, 2.5, o.type, o)}<div><b>${nomObjet(o)}</b>${lignesObjet(o)}<small>${qualiteTxt(o)}, vaut ${nb(prixObjet(o))} or</small></div>${bt(vers + o.id, 'Livrer', { c: 'go' })}</div>`).join('')}${bt('fermer', 'Annuler')}`);
}
/* Renforcer une pièce libre jusqu'à ce que la commande demande, puis la livrer au même endroit. */
function fenetreRenforcer(c) {
  const ligne = (o, etat, bouton) => `<div class="li obj">${icone(o.slot, o.set, 2.5, o.type, o)}<div><b>${nomObjet(o)}</b>${lignesObjet(o)}<small>${qualiteTxt(o)}</small>${etat}</div>${bouton}</div>`;
  aLivrer = c; ouvrir(`<h2>Préparer la commande</h2><div class="face">${icone(c.slot, c.set, 3, c.type)}<p><b>${nomObjet({ ...c, plus: 0 })}</b><br>${vouluTxt(c)}<br>Récompense : <b class="or">${coutTxt(c.gain)}</b></p></div><p class="soft">Renforce une pièce de ton stock, puis livre-la. Elle quittera ton stock pour de bon.</p>
    ${piecesCommande(c).slice(0, 12).map((o) => ligne(o, '<small class="ok">Prête à livrer</small>', bt('livrer:' + o.id, 'Livrer', { c: 'go' }))).join('')}${piecesARenforcer(c).slice(0, 12).map((o) => { const x = coutPlus(o); return ligne(o, `<small>Renforcement ${o.plus} sur ${c.val}</small>${manqueTxt(x)}`, bt('plus:' + o.id, `Renforcer à +${o.plus + 1}<small>${coutTxt(x)}</small>`, { off: !peutPayer(x) })); }).join('')}${bt('fermer', 'Fermer')}`); fenetre = [fenetreRenforcer, c];
}
/* Fin de l'histoire et bilan. S'ouvre une fois après la citadelle, une fois au dernier poinçon, puis depuis Guilde. */
let maitreAVoir = false;
function victoire() {
  const b = bilan(), maitre = maitreGuilde(), l = [['Jours écoulés', b.jours], ['Victoires', b.victoires], ['Monstres tués', b.monstres], ['Pièces passées par la forge', b.pieces], ["Chefs-d'œuvre forgés", b.chefs], ['Commandes livrées', b.livrees], ['Échos vaincus au degré 3', b.echos || null]].filter(([, v]) => v !== null);
  ouvrir(`<h2>${maitre ? 'Maître de la guilde' : 'Le feu est revenu'}</h2><div class="final">${typeof spriteFerrand === 'function' ? img(spriteFerrand(), 4) : ''}${img(sprite(FORGERON), 4)}</div>
    <p>${maitre ? "Seize poinçons, tous à toi. La marque de Ferrand, c'est de l'histoire ancienne." : "Ferrand a posé son marteau. La chaleur remonte, et toute la guilde vient se réchauffer chez toi. En bas, ses poinçons n'attendent que le tien."}</p>
    <div class="final">${S.heros.map((h, i) => `<div>${img(portrait(i), 2)}<small><b>${def(i).n}</b><br>niveau ${h.niv}</small></div>`).join('')}</div>
    <div>${l.map(([n, v]) => `<div class="pal"><span>${n}</span><b>${nb(v)}</b></div>`).join('')}</div>
    <p class="or">${maitre ? 'Tes seize poinçons sont posés.' : `${aPoser()} Gagne en menace ${MENACE_MAX} pour poser le suivant.`}</p>
    <div class="row bas">${maitre ? '' : bt('aller:donjons:' + b.prochain, 'Poser le suivant', { c: 'go x' })}${bt('fermer', 'Fermer', { c: maitre ? 'go x' : 'x' })}</div>`);
  S.bilan.vu = 1; maitreAVoir = false; sauver();
}
function fenetreEquiper(id) {
  const o = S.objets[id], l = S.heros.map((_, h) => h).filter((h) => peutPorter(h, o) && disponible(o, h)).map((h) => ({ h, c: comparer(h, o.slot, o, cible(), cibleM()) })).sort((a, b) => gain(b.c) - gain(a.c));
  ouvrir(`<h2>Équiper sur…</h2>${enTete(o)}
    ${l.map(({ h, c }, i) => { const p = S.objets[S.heros[h].gear[o.slot]]; return `<div class="li obj large">${img(portrait(h), 2.5)}<div><b>${def(h).n}</b><small>${p ? `À la place de : ${nomObjet(p)}` : 'Emplacement vide'}</small>${ecartsTxt(c, i)}<small class="soft">${pourQui(h)}</small></div>${bt(`poser:${h}:${id}`, `Équiper ${def(h).n}`)}</div>`; }).join('') || `<p>Personne dans la guilde ne porte ${ARMES_TYPES[o.type].pluriel.replace(/^des (?=[éa])/, "d'").replace(/^des /, 'de ')}.</p>`}${bt('fermer', 'Fermer')}`); mesurerListe(l.map((x) => x.c));
}
function rapport(R, ms) {
  const x = R.retour; if (x) { retenirRetour(x); if (onglet === 'donjons') afficher(); }
  if (!R.nb && !R.faits.length) return;
  ouvrir(`<h2>Pendant ton absence</h2><p>Durée : ${duree(ms)}.</p>${R.nb ? `<p>${pl(R.nb, 'expédition')}, dont ${R.victoires} réussie${R.victoires > 1 ? 's' : ''}.</p>${x.cause ? `<p>Dernière expédition, ${x.echo ? `écho, degré ${x.echo.deg + 1}, ` : ''}${min1(DONJONS[x.d].n)}. ${x.cause.texte}</p>` : ''}${decouverte(x, R.rencontres)}<p>Butin : <b class="or">${coutTxt(R.gains) || 'rien'}</b>${aidesTxt(R.aides) && `.${aidesTxt(R.aides)}`}</p>` : ''}${R.repos ? `<p class="soft">${reposTxt()}</p>` : ''}${R.recits.length ? `<div class="recit">${R.recits.map((x) => `<p><b>${DONJONS[x.d].n}${x.quoi === 'victoire' ? ', victoire' : ', nouveau donjon'}</b><br>${x.texte}</p>`).join('')}</div>` : ''}${R.poincons.length ? `<p class="or">${ico('poincon')} Ton poinçon est posé : ${R.poincons.map((d) => min1(DONJONS[d].n)).join(', ')}.</p>` : ''}${R.plans.length ? `<p class="ok">Plans trouvés : ${R.plans.join(', ')}.</p>` : ''}${R.faits.length ? `<p>Pièces terminées : ${R.faits.join(', ')}.</p>` : ''}${bt('fermer', 'Reprendre le marteau', { c: 'go' })}`);
}
const HERO_INTRO = (i) => ({ habit: HABITS[HEROS[i].classe], ...HEROS[i], arme: CLASSES[HEROS[i].classe].arme });
const intro = () => ouvrir(`<h2>Bienvenue à la guilde</h2><div class="row">${img(sprite(FORGERON), 4)}${img(heros(HERO_INTRO(0)), 4)}${img(heros(HERO_INTRO(1)), 4)}</div><p>Te voilà forgeron de la guilde. Un escalier s'est ouvert sous la cave, et le feu de ta forge baisse.</p><p>Brune et Éloi descendent voir ce qui l'aspire. Forge leur équipement : leur butin te servira à forger mieux.</p>${bt('fermer', 'Allumer la forge', { c: 'go' })}${bt('passer', 'Je connais déjà le jeu')}`);

/* La partie est ouverte ailleurs : cet onglet s'arrête pour ne pas écraser l'autre. */
function pause() {
  gele = 'onglet'; fenetre = null;
  ouvrir(`<h2>Ta partie est ouverte ailleurs</h2><p>Un autre onglet joue cette partie. Celui-ci s'est arrêté pour ne rien effacer.</p>${bt('recharger', 'Reprendre ici', { c: 'go' })}`);
}
const illisible = () => { ouvrir(`<h2>Ta partie n'a pas pu être lue</h2><p>${copie ? "Rien n'est effacé : une copie est gardée dans ce navigateur." : "La copie de secours n'a pas pu être enregistrée : garde le texte ci-dessous avant de continuer."} Tu peux aussi copier ce texte et le mettre à l'abri.</p><textarea id="texte" readonly rows="5" aria-label="Texte de ta partie"></textarea><div class="row">${bt('recharger', 'Réessayer', { c: 'go x' })}${bt('importer', 'Importer une partie', { c: 'x' })}${bt('neuve', 'Commencer une nouvelle partie', { c: 'x' })}</div>`); $('texte').value = vu; };

/* ---------- Partie en texte ---------- */
let importee = null;
const exporter = () => { sauver(); if (gele) return; ouvrir(`<h2>Exporter ma partie</h2><p>Copie ce texte et garde-le à l'abri. Il te servira à reprendre ta partie ici ou sur un autre appareil.</p><textarea id="texte" readonly rows="6" aria-label="Texte de ta partie"></textarea><div class="row">${bt('copier', 'Copier le texte', { c: 'go x' })}${bt('fermer', 'Fermer', { c: 'x' })}</div><p id="copie" role="status"></p>`); $('texte').value = JSON.stringify(S); };
const importer = (texte = '', erreur = '') => { ouvrir(`<h2>Importer une partie</h2><p>Colle ici le texte d'une partie exportée. Rien n'est remplacé avant ta confirmation.</p><textarea id="texte" rows="6" aria-label="Texte à importer" ${erreur ? 'aria-invalid="true" aria-describedby="erreur"' : ''}></textarea>${erreur ? `<p class="no" id="erreur" role="alert">${erreur}</p>` : ''}<div class="row">${bt('verifier', 'Vérifier ce texte', { c: 'go x' })}${bt('fermer', 'Annuler', { c: 'x' })}</div>`); $('texte').value = texte; if (erreur) $('texte').focus(); };
/* L'avis part sans service extérieur : une discussion sur le dépôt, ou un texte à envoyer soi-même. Tout ce qui part est visible dans la zone de texte. */
const DEPOT = 'https://github.com/AbbeSoury/forge_of_guild', AVIS_MAX = 1800;
const avis = () => {
  ouvrir(`<h2>Donner mon avis</h2><p>Complète ce texte. Les dernières lignes décrivent ta partie et ton navigateur : elles aident à corriger, mais tu peux les effacer.</p><textarea id="texte" rows="9" maxlength="${AVIS_MAX}" aria-label="Ton avis"></textarea><p>Avec un compte GitHub, publie-le : il sera visible par tous. Sinon, copie-le et envoie-le à la personne qui t'a fait découvrir le jeu.</p><div class="row">${bt('copier', 'Copier le texte', { c: 'go x' })}${bt('publier', 'Publier sur GitHub', { c: 'x' })}${bt('fermer', 'Fermer', { c: 'x' })}</div><p id="copie" role="status"></p>`);
  $('texte').value = `Ce qui m'a plu :\n\nCe qui m'a gêné ou bloqué :\n\nCe que j'aimerais voir :\n\n---\nPartie : ${pl(S.ouvert, 'donjon')} découvert${S.ouvert > 1 ? 's' : ''}, ${S.heros.map((h) => `${CLASSES[h.def.classe].n[+!!h.def.f]} niveau ${h.niv}`).join(', ')}\nÉcran : ${innerWidth} x ${innerHeight}\nNavigateur : ${navigator.userAgent}`;
};
/* Une partie collée doit se lire, puis s'afficher en entier, avant qu'on propose de la prendre. */
function lireTexte(texte) {
  const garde = S, f = fiche, v = volet;
  try { const l = lirePartie(texte.trim()); S = l.s; fiche = 0; conseil(); Object.values(ECRANS).forEach((e) => e()); ['pieces', 'mats', 'marchand'].forEach((k) => { volet = k; ECRANS.magasin(); }); return l; } catch (e) { return null; } finally { S = garde; fiche = f; volet = v; }
}
const resume = (s) => `${new Date(s.t).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })} : <b class="or">${nb(s.or)} or</b>, ${s.heros.map((h) => `${h.def.n} niveau ${h.niv}`).join(', ')}, ${pl(s.ouvert, 'donjon')} découvert${s.ouvert > 1 ? 's' : ''}.`;
/* La partie remplacée est gardée à part, une seule à la fois pour ne pas remplir le navigateur. */
function remplacer() {
  if (!importee) return; if (!gele) { sauver(); if (gele) return; }
  try { if (vu !== null) localStorage.setItem(CLE + '-avant-import', vu); } catch (e) { /* stockage indisponible */ }
  const l = importee; importee = null; gele = ''; mettreAncien(null); S = l.s; S.intro = 1; auDebut(); avancer(Date.now()); dlg.close(); dire('Ta partie est importée.'); apres = haut;
}

/* ---------- Clics ---------- */
let apres = null; /* à faire une fois l'écran redessiné */
const annonceRachat = (r) => dire(`${r.fonte ? 'Fondu' : 'Vendu'} : ${cessionTxt(r)}. Tu reçois ${coutTxt(r.gain)}.`, true);
const cederUne = (id, fonte, sur) => {
  const o = S.objets[id]; if (!cessible(o)) return 0;
  if (!sur && precieuse(o)) { confirmer(`${fonte ? 'Fondre' : 'Vendre'} cette pièce ?`, `<p><b>${nomObjet(o)}</b>, qualité ${qualite(o)}${o.eveil ? ', éveillée' : ''}. Tu recevras ${coutTxt(gainCession([o], fonte))}.</p>`, `${fonte ? 'fondre' : 'vendreobj'}:${id}:oui`, fonte ? 'Fondre' : 'Vendre'); return 1; }
  if (sur) dlg.close(); annonceRachat(ceder([id], fonte)); return 0;
};
/* Raconte ce qu'« Équiper vite » a changé sur un aventurier. g0 : ce qu'il portait avant. */
function viteTxt(h, g0) {
  const l = Object.keys(SLOTS).filter((s) => g0[s] !== S.heros[h].gear[s]).map((s) => (S.heros[h].gear[s] ? nomObjet(S.objets[S.heros[h].gear[s]]) : `${SLOTS[s].n.toLowerCase()} retiré`)); if (!l.length) return '';
  return `${def(h).n} change ${pl(l.length, 'pièce')} : ${l.slice(0, 3).join(', ')}${l.length > 3 ? ` et ${pl(l.length - 3, 'autre')}` : ''}.`;
}
const chanceTxt = (a, b) => (memeChance(a, b) ? `Réussite ${pct(b.chance)}, force ${fleche(nb(a.r * 100), nb(b.r * 100))}.` : `Réussite ${fleche(pct(a.chance), pct(b.chance))}.`);
const porter = (h, id) => { const o = S.objets[id]; if (!o || !disponible(o, +h) || !peutPorter(+h, o)) return; const c = comparer(+h, o.slot, o, cible(), cibleM()); equiper(+h, +id); dire(`${def(+h).n} porte : ${nomObjet(o)}. ${chanceTxt(c.f0, c.f1)}`); };
const commandeDe = (i, cle) => { const c = S.commandes.liste[i]; return c && cleCommande(c) === cle ? c : null; };
const enPartance = (e) => { vueScene = e.equipe[0]; dire(`C'est parti ! ${equipeTxt(e.equipe)} dans ${e.echo ? "l'écho, " : ''}${min1(DONJONS[e.d].n)}, retour dans ${duree(e.dur)}.`); apres = () => { haut(); const b = $('barre'); if (b) b.focus({ preventScroll: true }); }; };
/* Au téléphone, choisir dans la liste la replie et montre la fiche. */
const replier = () => { const plie = djOuvert; vueScene = 'prep'; pour = null; djOuvert = false; if (plie) apres = () => { $('fiche-dj').scrollIntoView(); const b = parCle('djs', $('view')); if (b.getClientRects().length) b.focus({ preventScroll: true }); }; };
const voirEcho = () => { echoVu = true; echoDeg = 0; replier(); };
let aRetirer = null;
/* Répondre au visiteur : ce qui coûte, détruit ou se perd demande confirmation. id : la pièce livrée, ou « oui ». */
function repondreVisiteur(cle, i, id) {
  const v = visiteurPresent(), o = v && v.cle === cle && v.offres.find((x) => x.i === +i); if (!v || v.cle !== cle || (+i >= 0 && !(o && o.payable))) { dlg.close(); return 0; }
  if (!id && +i < 0) { confirmer('Laisser passer\u00a0?', `<p>Adieu à ces deux offres. Un autre visiteur viendra dans un jour environ.</p>`, `repondre:${cle}:-1:oui`, 'Laisser passer', 'Attendre'); return 1; }
  if (!id && o.livre) { fenetreLivrer({ ...o.livre, gain: o.gain }, `repondre:${cle}:${i}:`, 'Livrer à la collectionneuse'); return 1; }
  if (!id && Object.keys(o.cout).length) { confirmer(o.piece ? 'Sauver cette pièce\u00a0?' : 'Acheter ce lot\u00a0?', `<p>Tu reçois <b class="or">${prendTxt(o)}</b>.</p><p>Tu paies ${coutIco(o.cout)}</p>`, `repondre:${cle}:${i}:oui`, o.piece ? 'La sauver' : 'Acheter', 'Annuler'); return 1; }
  const r = repondre(+i, o && o.livre ? +id : undefined); dlg.close(); if (!r) dire("Cette offre n'est plus possible. Rien n'a été dépensé."); else if (o) dire(`${r.livree ? `Livré\u00a0: ${nomObjet(r.livree)}. ` : ''}Tu reçois ${prendTxt(o)}.${r.piece ? ` ${porteur(r.piece.id) >= 0 ? `${def(porteur(r.piece.id)).n} s'en équipe.` : 'La pièce est au stock.'}` : ''}`); else dire(`${v.n}\u00a0: offres refusées.`); return 0;
}
/* Depuis le carnet, on garde ses réglages et sa place. D'ailleurs, on arrive sur la pièce, et le carnet montre sa ligne. */
const versPlan = (set, slot, type, facon) => {
  const ici = onglet === 'forge' && voletF === 'forger' && type === undefined; choix = { ...choix, set: +set, slot, type: type || choix.type, ...(ici ? {} : { facon: facon || 'equilibree' }) }; if (ici) return;
  onglet = 'forge'; voletF = 'forger'; petites = !!SETS[set].petite; dlg.close();
  apres = () => { $('plans').scrollIntoView(); $('plan').focus({ preventScroll: true }); const l = $('plans').querySelector('.rayon'), b = l.querySelector('[aria-pressed=true]'); if (b) l.scrollTop += b.getBoundingClientRect().top - l.getBoundingClientRect().top - 60; };
};
const ACTIONS = {
  /* Le premier choix est gratuit, mais on ne revient pas à « aucune ». */
  voie: (k, cle, sur) => {
    const v = etatVoies().find((x) => x.cle === k), o = v.options.find((x) => x.cle === cle); if (!v.ouverte || o.pris || !v.payable) { if (sur) dlg.close(); return 0; }
    if (!sur) { confirmer(`${v.n}\u00a0: ${o.n}\u00a0?`, `<p>${o.t}</p><p>${v.choix ? `Tu quittes ${v.options.find((x) => x.pris).n} et tu paies <b class="or">${nb(v.cout.or)} or</b>.` : "Ce premier choix est gratuit. Ensuite, changer coûte de l'or, et tu ne peux plus revenir à aucun choix."}</p>`, `voie:${k}:${cle}:oui`, v.choix ? 'Changer' : 'Choisir', 'Annuler'); return 1; }
    if (choisirVoie(k, cle)) dire(`${v.n}\u00a0: ${o.n}.`); dlg.close(); return 0;
  },
  repondre: repondreVisiteur, echo: () => { voirEcho(); }, degre: (m) => { echoDeg = +m; },
  defier: (m, sur) => {
    if (sur) dlg.close(); m = +m; const E = echoSemaine(S.equipe); if (!E || !E.degres[m].possible || S.exp.length >= expMax() || !S.equipe.length || S.equipe.some(enRoute)) return 0;
    const f = estimer(S.equipe, ECHO, m);
    if (!sur && f.chance < 0.2) { confirmer(`${pct(f.chance)} de réussite${estimee(ECHO)}`, `<p>${maj(equipeTxt(S.equipe))} ${S.equipe.length > 1 ? 'ont' : 'a'} toutes les chances d'échouer. Tu ne perds que ${duree(f.dur)} et tu peux réessayer.</p>`, `defier:${m}:oui`, 'Envoyer quand même', 'Mieux préparer'); return 1; }
    const e = partir(ECHO, m, [...S.equipe], false, Date.now()); if (e) enPartance(e); return 0;
  },
  facon: (k) => { choix.facon = k; }, lent: (x) => { choix.lent = x === '1'; }, but: (k) => { S.but = k; }, plan: versPlan, bilan: () => { victoire(); return 1; },
  annulerForge: (i, cle, sur) => {
    if (sur || dlg.open) dlg.close(); const f = sur ? aRetirer : S.file[i], n = S.file.indexOf(f); if (n < 0 || cleFile(f) !== cle) return 0;
    if (!sur && f.fait > MIN) { aRetirer = f; confirmer('Retirer cette pièce ?', `<p><b>${nomFile(f)}</b> : tu récupères tous ses matériaux${f.aide ? ' et ton aide' : ''}, mais les ${duree(f.fait)} de travail sont perdues.</p>`, `annulerForge:${i}:${cle}:oui`, 'Retirer', 'Continuer'); return 1; }
    const c = retirerFile(n); if (c) dire(`Retiré de la file : ${nomObjet({ ...f, plus: 0 })}. Tu récupères ${coutTxt(c)}${f.aide ? ` et ton aide, ${AIDES[f.aide].n}` : ''}.`); return 0;
  },
  preparer: (i, cle) => { const c = commandeDe(i, cle); if (!c || !piecesARenforcer(c).length) return 0; fenetreRenforcer(c); return 1; },
  livraison: (i, cle) => { const c = commandeDe(i, cle); if (!c || !piecesCommande(c).length) return 0; fenetreLivrer(c); return 1; },
  livrer: (id) => { const o = S.objets[id], g = livrer(S.commandes.liste.indexOf(aLivrer), +id); aLivrer = null; dlg.close(); dire(g ? `Livré : ${nomObjet(o)}. Tu reçois ${coutTxt(g)}.` : 'Cette commande a changé. Rien n\'a été livré.'); },
  garder: (i, cle) => { const c = commandeDe(i, cle); if (c) dire(garderCommande(+i) ? `Commande gardée : ${nomObjet({ ...c, plus: 0 })}. Elle reste jusqu'à sa livraison.` : 'Cette commande partira au prochain renouvellement.'); },
  voircommande: (i, cle) => { const c = commandeDe(i, cle); if (c) versPlan(c.set, c.slot, c.type, c.but === 'facon' ? c.val : ''); },
  /* Un second toucher referme le codex : on retrouve l'écran quitté, à la même hauteur. */
  codex: () => { if (onglet === 'codex') { const { y } = avantCodex; onglet = avantCodex.onglet; apres = () => scrollTo(0, y); } else { avantCodex = { onglet, y: scrollY }; onglet = 'codex'; apres = haut; } },
  onglet: (k) => { onglet = k; vus = TRANCHE; apres = haut; }, voletf: (k) => { voletF = k; }, petites: (x) => { petites = x === '1'; }, toutes: () => { toutes = true; }, file: () => { fenetreFile(); return 1; }, type: (k) => { choix.type = k; },
  forger: () => { if (!lancerForge(choix.set, choix.slot, choix.type, { facon: faconChoisie(), lent: lenteChoisie(), aide: aideChoisie() || undefined })) return; choix.aide = ''; const f = S.file[S.file.length - 1]; dire(`${S.file.length > 1 ? "Dans la file d'attente" : "Sur l'enclume"} : ${nomFile(f)}, ${duree(f.besoin)} de forge.`); },
  am: (k) => { if (am(k) >= AMELIOS[k].max) return; const c = AMELIOS[k].cout(am(k)); if (!peutPayer(c)) return; payer(c); S.am[k] = am(k) + 1; const t = `${AMELIOS[k].n} : niveau ${am(k) + (AMELIOS[k].zero ? 0 : 1)}.`; noter(t); dire(t); if (k === 'bureau') garnirBureau(Date.now()); },
  recruter: (i, n) => { const c = S.recrues.liste[i]; if (c && c.def.n === n && recruter(+i)) dire(`${n} rejoint la guilde.`); },
  vite: (h) => {
    const d = h === undefined ? (echoIci() ? ECHO : S.sel) : cible(), m = h !== undefined ? cibleM() : d === ECHO ? degreEcho() : S.selM, l = h === undefined ? [...S.equipe] : [+h]; if (!l.length) return 0;
    const eq = h === undefined ? S.equipe : equipeDe(+h), f0 = estimer(eq, d, m), g0 = l.map((x) => S.heros[x].gear), { repli } = equiperEquipe(l, d, m, butIci(d)); const t = l.map((x, i) => viteTxt(x, g0[i])).filter(Boolean);
    const texte = `${t.join(' ') || `${equipeTxt(l)} ${l.length > 1 ? 'portent' : 'porte'} déjà la meilleure tenue pour ${lieuTxt(d)}.`}${repli ? ' ' + REPLI : ''} ${chanceTxt(f0, estimer(eq, d, m))}`;
    dire(texte); if (h === undefined) return 0; message = texte; return 3;
  },
  nu: (h, sur) => { if (!sur) { confirmer(`Tout retirer à ${def(+h).n} ?`, `<p>${pl(Object.keys(S.heros[h].gear).length, 'pièce')} retourne${Object.keys(S.heros[h].gear).length > 1 ? 'nt' : ''} au stock. Rien n'est perdu.</p>`, `nu:${h}:oui`, 'Tout retirer', 'Annuler'); return 1; } S.heros[h].gear = {}; dlg.close(); dire(`${def(+h).n} n'a plus d'équipement.`); },
  renvoyer: (h) => { confirmer(`Renvoyer ${def(+h).n} ?`, '<p>Son niveau sera perdu. Son équipement retourne au stock.</p>', 'adieu:' + h, 'Renvoyer'); return 1; },
  adieu: (h) => { renvoyer(+h); fiche = 0; dlg.close(); },
  sublimer: (id) => { const o = S.objets[id]; if (o && sublimer(o)) dire(`${nomObjet(o)} : qualité ${QUALITES[o.q].n}.`); return 2; }, eveiller: (id) => { const o = S.objets[id]; if (o && eveiller(o)) dire(`${nomObjet(o)} : pièce éveillée.`); return 2; },
  fondre: (id, sur) => cederUne(+id, true, sur), vendreobj: (id, sur) => cederUne(+id, false, sur),
  verrou: (id) => { const o = S.objets[id]; if (!o) return; if (o.verrou) delete o.verrou; else o.verrou = 1; dire(`${nomObjet(o)} : ${o.verrou ? 'pièce verrouillée. Impossible de la vendre, de la fondre ou de la livrer' : 'pièce déverrouillée'}.`); },
  lotdem: (quoi) => {
    const l = piecesLot(lotQ, filtre === 'tout' ? undefined : filtre), fonte = quoi === 'fondre'; if (!l.length) return 0; lotIds = l.map((o) => o.id);
    const noms = [...l].sort((a, b) => prixObjet(b) - prixObjet(a)).slice(0, 5).map(nomObjet);
    confirmer(`${fonte ? 'Fondre' : 'Vendre'} ${pl(l.length, 'pièce')} ?`, `<ul class="recap">${QUALITES.map((q, i) => [q, l.filter((o) => o.q === i).length]).filter(([, n]) => n).map(([q, n]) => `<li>Qualité <b style="color:${q.c}">${q.n}</b> : ${n}</li>`).join('')}</ul><p>${l.length > 5 ? 'Les plus chères' : 'Dans le lot'} : ${noms.join(', ')}.</p><p>Tu recevras <b class="or">${coutTxt(gainCession(l, fonte))}</b>. Tu pourras annuler tant que tu ne vends ou ne fonds rien d'autre.</p>`, 'lotgo:' + quoi, fonte ? 'Fondre le lot' : 'Vendre le lot'); return 1;
  },
  lotgo: (quoi) => { const r = ceder(lotIds, quoi === 'fondre'); lotIds = []; dlg.close(); if (r) annonceRachat(r); },
  ameliorer: (id) => { if (S.objets[id] && porteur(+id) < 0) fenetrePiece(+id); return 1; },
  equipersur: (id) => { if (S.objets[id] && porteur(+id) < 0) fenetreEquiper(+id); return 1; }, poser: (h, id) => { dlg.close(); porter(h, id); },
  volet: (k) => { volet = k; }, vus: () => { vus += TRANCHE; },
  djs: () => { djOuvert = !djOuvert; }, scene: (h) => { vueScene = h === 'prep' ? h : +h; apres = haut; }, dj: (d) => { echoVu = false; S.sel = +d; S.selM = 0; replier(); }, menace: (m) => { S.selM = +m; },
  eq: (h) => { h = +h; S.equipe = S.equipe.includes(h) ? S.equipe.filter((x) => x !== h) : [...S.equipe, h].slice(-EQUIPE_MAX); },
  partir: (b, sur) => {
    if (sur) dlg.close(); if (S.exp.length >= expMax() || !S.equipe.length || S.equipe.some(enRoute)) return 0;
    const f = estimer(S.equipe, S.sel, S.selM), D = DONJONS[S.sel];
    if (!sur && f.chance < 0.2) { confirmer(`${pct(f.chance)} de réussite${estimee(S.sel)}`, `<p>${maj(equipeTxt(S.equipe))} ${S.equipe.length > 1 ? 'ont' : 'a'} toutes les chances d'échouer dans ${min1(D.n)}. Un échec rapporte peu : environ un cinquième du butin et moins de la moitié de l'expérience.</p><p>Personne n'est blessé et rien n'est perdu, sauf ${duree(f.dur)}.</p>`, `partir:${b}:oui`, 'Envoyer quand même', 'Mieux préparer'); return 1; }
    enPartance(partir(S.sel, S.selM, [...S.equipe], b === '1', Date.now())); return 0;
  },
  boucle: (h) => { const e = S.exp.find((x) => x.equipe[0] === +h); if (e) e.boucle = !e.boucle; }, fiche: (h) => { fiche = +h; },
  pas: () => { pas = pas === 1 ? 5 : pas === 5 ? 25 : 1; },
  pt: (k) => { const H = S.heros[fiche], n = Math.min(pas, H.pts); H.pts -= n; H.alloc[k] = (H.alloc[k] || 0) + n; },
  redis: () => { redistribuer(fiche); }, apprendre: (h, rang) => { fenetreComp(+h, +rang); return 1; },
  comp: (h, rang, cle, sur) => {
    const { n } = COMPETENCES[cle], c = coutComp(+h, +rang), la = COMPETENCES[S.heros[h].comp[rang]];
    if (!sur && c.or) { confirmer(`Prendre ${n} ?`, `<p>${def(+h).n} oublie ${la.n}. Tu paies <b class="or">${nb(c.or)} or</b>.</p>`, `comp:${h}:${rang}:${cle}:oui`, 'Changer', 'Annuler'); return 1; }
    dlg.close(); if (choisirComp(+h, +rang, cle)) dire(`${def(+h).n} apprend : ${n}.`); return 0;
  },
  guide: () => {
    const G = guide(); if (!G) return 0; onglet = G.onglet; if (onglet === 'forge') { voletF = 'forger'; petites = false; } if (G.h !== undefined) fiche = G.h;
    apres = () => { const x = !enVue(G) && cibleGuide(guide()); if (!x) { haut(); return; } x.scrollIntoView({ block: 'center' }); const b = x.matches('button') ? x : x.querySelector('button'); if (b) b.focus({ preventScroll: true }); };
  },
  passer: () => { S.tuto = 0; if (dlg.open) dlg.close(); dire("Premiers pas terminés. L'essentiel reste dans les paramètres : « Comment jouer »."); },
  essentiel: () => { ouvrir(`<h2>Comment jouer</h2><p>Forge des pièces, envoie ton équipe en donjon, et sers-toi du butin pour forger mieux.</p>${essentiel()}<div class="bas pile">${bt('fermer', 'Fermer', { c: 'go' })}</div>`); return 1; },
  recharger: () => { location.reload(); return 1; }, neuve: () => { gele = ''; oublierLignee(); S.intro = 1; afficher(); intro(); return 1; },
  reset: () => { confirmer('Tout recommencer ?', "<p>Ta partie en cours sera effacée" + (lien ? ', ici et en ligne' : '') + ". Tu peux d'abord l'exporter en texte.</p>", 'oui', 'Effacer', 'Garder ma partie'); return 1; },
  oui: () => { mettreAncien(null); S = nouvellePartie(); S.intro = 1; auDebut(); avancer(Date.now()); afficher(); intro(); return 1; },
  exporter: () => { exporter(); return 1; }, importer: () => { importer(); return 1; },
  parametres: () => { parametres(); return 1; },
  avis: () => { avis(); return 1; }, publier: () => { open(`${DEPOT}/issues/new?${new URLSearchParams({ title: 'Avis de joueur', body: $('texte').value })}`, '_blank', 'noopener'); return 1; },
  copier: () => {
    const t = $('texte'), fini = (ok) => { if ($('copie')) $('copie').textContent = ok ? 'Texte copié.' : 'La copie automatique est bloquée : le texte est sélectionné, copie-le à la main.'; };
    t.focus(); t.select(); t.setSelectionRange(0, t.value.length); const main = () => { let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* refusé */ } fini(ok); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(() => fini(true), main); else main(); return 1;
  },
  verifier: () => {
    const t = $('texte').value; importee = t.trim() ? lireTexte(t) : null;
    if (!importee) { importer(t, t.trim() ? "Ce texte n'est pas une partie lisible. Vérifie qu'il est copié en entier." : "Colle d'abord le texte d'une partie."); return 1; }
    const s = importee.s; confirmer('Remplacer ta partie ?', `<p>Partie du ${resume(s)}</p>${importee.repare ? '<p class="no">Il manquait des morceaux : cette partie a été réparée.</p>' : ''}<p>${gele ? 'Elle prendra la place de la partie illisible.' : "Ta partie actuelle sera remplacée. Exporte-la d'abord si tu veux y revenir."}</p>`, 'remplacer', 'Remplacer', 'Annuler'); return 1;
  },
  remplacer: () => { remplacer(); },
  aller: (k, x, y) => { onglet = k; vus = TRANCHE; if (k === 'heros' && x) fiche = +x; if (k === 'magasin' && x) volet = x; if (x === 'echo') voirEcho(); else if (k === 'donjons' && x) { echoVu = false; S.sel = +x; S.selM = S.menace[x]; vueScene = 'prep'; pour = null; djOuvert = false; } if (k === 'forge') voletF = VOLETSF[x] || 'forger'; if (k === 'forge' && x && !VOLETSF[x]) { petites = false; choix = { ...choix, set: 0, slot: 'arme', type: x, facon: 'equilibree' }; } dlg.close(); const ou = x === 'commandes' || x === 'visiteur' ? x : x === 'voie' ? 'voies' : k === 'donjons' && x ? 'fiche-dj' : y ? 'comps' : ''; apres = () => { if (ou && $(ou)) { $(ou).scrollIntoView(); if (x === 'commandes') $('commandes').querySelector('h2').focus({ preventScroll: true }); const b = y && $('comps').querySelector('button.go'); if (b) b.focus({ preventScroll: true }); } else haut(); const w = x === 'voie' && $('voies').querySelector('.voie button'); if (w) w.focus({ preventScroll: true }); }; }, lot: (n) => { lot = n === 'tout' ? n : lotAchat = +n; },
  acheter: (k) => { const n = lotAchat; if (acheter(k, n)) dire(`Acheté : ${nb(n)} ${nomRes(k, n)}. Il te reste ${nb(S.or)} or.`); },
  vendre: (k, sur) => {
    const n = Math.min(stock(k), lot === 'tout' ? Infinity : lot); if (!n) return 0;
    if (!sur && matRare(k)) { confirmer(`Vendre ${nb(n)} ${nomRes(k, n)} ?`, `<p>C'est un matériau rare. Tu recevras ${nb(n * prixVente(k))} or.</p>`, `vendre:${k}:oui`, 'Vendre'); return 1; }
    if (sur) dlg.close(); vendre(k, n); annonceRachat(S.rachat); return 0;
  },
  racheter: () => { const r = S.rachat, ok = racheter(); dire(ok ? `Annulé : ${cessionTxt(r)} de retour au stock.` : r ? `Pour annuler, il faut rendre ${coutTxt(r.gain)}.` : "Il n'y a plus rien à annuler."); },
  arme: (type, s, q) => { const a = S.boutique.armes[type][s]; if (!a || a.q !== +q) return; const o = acheterArme(type, +s); if (o) dire(S.journal[0]); },
  fermer: () => { if (gele === 'illisible') { illisible(); return 1; } dlg.close(); return 1; },
  gear: (h, s, vue) => { fenetreObjet(+h, s, vue); return 1; }, vue: (v) => { fenetre[3] = v; return 2; }, toutvoir: () => { fenetre[4] = true; return 2; },
  plus: (id) => { const o = S.objets[id], c = coutPlus(o); if (o.plus < plusMax() && peutPayer(c)) { payer(c); o.plus++; dire(`Renforcée : ${nomObjet(o)}.`); } return 2; },
  retremper: (id, st) => { const o = S.objets[id], a = valeurLigne(o, st); if (retremper(o, st)) { const b = valeurLigne(o, st); dire(a === b && voie('reprise') === 'trempe' ? `Pas mieux\u00a0: la ligne reste à ${nb(a)}.` : `${STATS[st].n} : ${fleche(nb(a), nb(b))}.`); } return 2; },
  mettre: (h, id) => { porter(h, id); return 2; },
  retirer: (h, s) => { const o = S.objets[S.heros[h].gear[s]]; delete S.heros[h].gear[s]; if (o) { const v = voyageDe(o.id); dire(v ? `Retiré : ${nomObjet(o)}. La pièce est en route, elle revient dans ${duree(retourPrevu(v) - Date.now())}.` : `Retiré : ${nomObjet(o)}, de retour au stock.`); } return 2; },
};
/* Double clic : ces gestes dépensent ou détruisent, et la liste bouge sous le doigt. Le second clic ne compte pas.
   Vendre des matériaux peut se répéter, mais pas glisser sur la ligne voisine. */
const UNE_FOIS = ['voie', 'repondre', 'defier', 'livrer', 'garder', 'annulerForge', 'arme', 'redis', 'comp', 'am', 'recruter', 'fondre', 'vendreobj', 'racheter', 'sublimer', 'eveiller', 'retremper', 'plus', 'lotdem', 'lotgo', 'nu', 'partir', 'reset', 'oui', 'renvoyer', 'adieu', 'remplacer', 'verifier', 'neuve'], DOUBLE = 500;
let dernier = { a: '', t: -DOUBLE };
function enTrop(a, t) {
  const quoi = a.split(':')[0], unique = UNE_FOIS.includes(quoi); if (!unique && quoi !== 'vendre') return false;
  if (Math.abs(t - dernier.t) < DOUBLE && (unique || a !== dernier.a)) return true;
  dernier = { a, t }; return false;
}
/* Ce que le joueur a fait de sa partie, sans le temps qui passe ni le donjon affiché. */
const empreinte = () => JSON.stringify(S, (k, v) => (['t', 'sel', 'selM'].includes(k) ? undefined : v));
document.addEventListener('click', (e) => {
  appui = 0; const b = e.target.closest('[data-a]'); if (!b || b.disabled || !b.dataset.a || enTrop(b.dataset.a, e.timeStamp)) return;
  touche = e.detail && $('view').contains(b) ? [cleDe(b), b.getBoundingClientRect().top] : null;
  const [a, ...args] = b.dataset.a.split(':'), avant = lien && empreinte(), r = ACTIONS[a](...args); if (lien && avant && !a.startsWith('compte') && empreinte() !== avant) noterGeste(); if (r !== 3) message = ''; if (r === 1) { touche = null; return; }
  afficher(); if (gele) return; if (apres) { apres(); apres = null; }
  if (r === 2 && fenetre) { const y = dlg.scrollTop, foc = memoFocus(dlg); const [f, ...x] = fenetre; f(...x); dlg.scrollTop = y; rendreFocus(foc, dlg); }
});
const LISTES = {
  aide: (v) => { choix.aide = v; }, pour: (v) => { pour = +v; message = ''; },
  filtre: (v) => { filtre = v; vus = TRANCHE; }, tri: (v) => { tri = v; vus = TRANCHE; }, lotq: (v) => { lotQ = +v; },
};
document.addEventListener('change', (e) => { listeLa = 0; if (LISTES[e.target.id]) { LISTES[e.target.id](e.target.value); afficher(); } });
/* Ne rien redessiner entre l'appui et le relâchement, sinon le clic se perd, ni sous une liste déroulante ouverte.
   Rien ne dit qu'une liste s'est fermée sans choix : on l'oublie au geste suivant, ou après LISTE_MAX. */
let appui = 0, listeLa = 0;
const APPUI_MAX = 8000, LISTE_MAX = 60000, ouvreListe = () => performance.now() + LISTE_MAX, occupe = () => performance.now() < Math.max(listeLa, appui), relacher = () => { if (appui) appui = performance.now() + 250; };
document.addEventListener('pointerdown', (e) => { appui = performance.now() + APPUI_MAX; listeLa = e.target.tagName === 'SELECT' ? ouvreListe() : 0; }, true);
document.addEventListener('pointerup', relacher, true); document.addEventListener('pointercancel', () => { appui = listeLa = 0; }, true); /* le doigt fait défiler la page */
document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons && appui > performance.now() + 250) relacher(); }, { passive: true });
document.addEventListener('keydown', (e) => { const liste = e.target.tagName === 'SELECT'; if (e.key === ' ' && !liste) appui = performance.now() + APPUI_MAX; if (liste && ([' ', 'Enter', 'F4'].includes(e.key) || e.altKey)) listeLa = ouvreListe(); if (e.key === 'Escape') listeLa = 0; }, true);
document.addEventListener('keyup', (e) => { if (e.key === ' ') relacher(); }, true);
document.addEventListener('focusout', (e) => { if (e.target.tagName === 'SELECT') listeLa = 0; });

/* ---------- Démarrage ---------- */
S = charger() || nouvellePartie(); [['codex', 'biblio'], ['reglages', 'reglages']].forEach(([b, k]) => $(b).insertAdjacentHTML('afterbegin', img(spriteIcone(k), 2))); boucleScene(0);
{ const parti = Date.now() - S.t, R = avancer(Date.now()), premier = !S.intro; S.intro = 1; if (R.poincons.length && maitreGuilde()) maitreAVoir = true; if (repare) noter(`Ta partie était abîmée : elle a été réparée${copie ? ', et une copie est gardée' : ''}.`); afficher(); if (gele === 'illisible') illisible(); else if (gele) { /* déjà en pause */ } else if (premier) intro(); else if (parti > MIN) rapport(R, parti); }
document.addEventListener('toggle', (e) => { if (e.target.id) { if (e.target.open) ouverts.add(e.target.id); else ouverts.delete(e.target.id); } }, true);
/* Une page ouverte mais délaissée compte comme une absence. */
let tics = 0, geste = Date.now();
['pointerdown', 'keydown', 'wheel'].forEach((x) => addEventListener(x, () => { geste = Date.now(); }, { capture: true, passive: true }));
setInterval(() => {
  if (gele) return;
  const avant = S.t, R = avancer(Date.now(), geste), absent = Date.now() - avant, long = absent > 5 * MIN && !dlg.open;
  if (R.poincons.length && maitreGuilde()) maitreAVoir = true;
  if (R.change) { plusTard = true; if (!long) annoncer(R); }
  if (plusTard && !occupe()) afficher(); else { vivant(); if (++tics % 30 === 0) sauver(); }
  if (long && !gele) rapport(R, absent);
  if (!dlg.open && !occupe() && !gele) { const a = annonceBoss(); if (a) fenetreAnnonce(a); }
  if (etapeTuto() > TUTO && !dlg.open && !occupe() && !gele) finTuto();
  /* La fin de l'histoire attend que le rapport d'absence, ou toute autre fenêtre, soit fermé. */
  if ((bilanAVoir() || maitreAVoir) && !dlg.open && !occupe() && !gele) victoire();
}, 150);
addEventListener('pagehide', sauver);
/* Un téléphone peut fermer une page en arrière-plan sans prévenir. */
document.addEventListener('visibilitychange', () => { if (document.hidden) sauver(); });
addEventListener('storage', (e) => { if (e.key === CLE && e.newValue !== null && e.newValue !== vu && !gele) pause(); });
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
/* Une fenêtre qui protège la partie ne se ferme pas avec Échap. */
dlg.addEventListener('cancel', (e) => { if (gele) e.preventDefault(); });
dlg.addEventListener('close', () => { if (gele) { dlg.showModal(); return; } if (annonceLue === S) { S.annonce = 0; sauver(); } annonceLue = null; fenetre = null; placerToast(); if (document.activeElement === document.body || dlg.contains(document.activeElement)) rendreFocus(retourFocus, document); });
