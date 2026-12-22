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
  try { const l = lirePartie(vu); repare = l.repare; if (repare) copie = mettreDeCote(); return l.s; } catch (e) { gele = 'illisible'; copie = mettreDeCote(); return null; }
};
const nb = (n) => Math.round(n).toLocaleString('fr-FR');
const pct = (x) => Math.round(x * 100) + ' %';
const pl = (n, m) => `${nb(n)} ${m}${n > 1 ? 's' : ''}`;
const min1 = (t) => t.replace(/^L/, 'l');
const de = (n) => (/^[AEIOUYÉH]/.test(n) ? "d'" : 'de ') + n;
function duree(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)); if (s < 60) return s + ' s';
  const m = Math.floor(s / 60); if (m < 60) return m + ' min' + (s % 60 ? ' ' + String(s % 60).padStart(2, '0') : '');
  return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
}
const coutTxt = (c) => Object.entries(c).map(([k, v]) => `${nb(v)} ${nomRes(k, v)}`).join(', ');
const coutDetail = (c) => Object.entries(c).map(([k, v]) => `<span class="${stock(k) >= v ? 'ok' : 'no'}">${nb(v)} ${nomRes(k, v)}</span> (tu as ${nb(stock(k))})`).join(', ');
const bt = (a, t, o = {}) => `<button data-a="${a}" ${o.id ? `id="${o.id}"` : ''} class="${o.c || ''}" ${o.on === undefined ? '' : `aria-pressed="${!!o.on}"`} ${o.off ? 'disabled' : ''}>${t}</button>`;
const stTxt = (st, v) => `<span style="color:${STATS[st].c}">${nb(v)}${STATS[st].u || ''} ${STATS[st].n.toLowerCase()}</span>`;

let onglet = 'forge', choix = { set: 0, slot: 'arme', type: 'marteau' }, fiche = 0, lot = 1, filtre = 'tout', message = '', butinOuvert = false;
const ONGLETS = { forge: 'Forge', stock: 'Stock', boutique: 'Boutique', donjons: 'Donjons', heros: 'Aventuriers', codex: 'Codex', guilde: 'Guilde' };

/* ---------- Sprites utiles ---------- */
const icone = (slot, set, t = 2.5, type = 'epee') => { const [c, d] = SETS[set].col; if (slot === 'arme' && type !== 'epee') return img(sprite(ARMES[type], { c, d }), t * 1.35); return img(sprite(OBJETS[slot], slot === 'anneau' || slot === 'amulette' ? { y: c, Y: d, c, d } : { c, d }), t); };
const portrait = (h) => heros(def(h), Object.fromEntries(Object.entries(S.heros[h].gear).map(([s, id]) => [s, SETS[S.objets[id].set].col])));

/* ---------- Écrans ---------- */
function rangAmelio(k) {
  const u = AMELIOS[k], l = am(k), c = l < u.max && u.cout(l);
  return `<div class="up li"><div><h3>${u.n}, niveau ${u.zero ? l : l + 1}</h3><p>${u.fx(l)}</p>${c ? `<p class="ok">Ensuite : ${u.fx(l + 1)}</p>` : ''}</div>${c ? bt('am:' + k, `Améliorer<small>${coutTxt(c)}</small>`, { off: !peutPayer(c) }) : '<b>Maximum</b>'}</div>`;
}
const lignesObjet = (o) => `<div class="ln">${Object.entries(statsObjet(o)).map(([s, v]) => stTxt(s, v)).join('')}</div>`;
const qualite = (o) => `<b style="color:${QUALITES[o.q].c}">${QUALITES[o.q].n}</b>`;
const pct1 = (x) => (x * 100).toLocaleString('fr-FR', { maximumFractionDigits: x < 0.1 ? 1 : 0 }) + ' %';
const tableQualite = (set) => `<div><h3>Chances de qualité, maîtrise ${maitrise(set)}</h3>${chancesQualite(maitrise(set)).map((c, i) => `<div class="qual"><span style="color:${QUALITES[i].c}">${maj(QUALITES[i].n)}</span><div class="bar"><i style="width:${c * 100}%;background:${QUALITES[i].c}"></i></div><b>${pct1(c)}</b></div>`).join('')}</div>`;
const porteursDe = (type) => { const l = S.heros.map((_, h) => def(h)).filter((x) => x.arme === type).map((x) => x.n); return l.length ? 'pour ' + l.join(', ') : 'personne pour l\'instant'; };
const connus = (set) => SETS[set].slots.filter((s) => S.plans[set + '-' + s]).length;
const ECRANS = {
  forge() {
    const f = S.file[0], { set, slot } = choix, a = S.plans[set + '-' + slot], cout = coutForge(set, slot), m = SETS[set].metal;
    const pourquoi = !a ? `Ce plan tombe sur ${SETS[set].petite ? 'les monstres' : DONJONS[SETS[set].don].boss}, dans ${min1(DONJONS[SETS[set].don].n)}.` : !forgeable(set, slot) ? `Améliore le foyer pour travailler : ${m}.` : S.file.length >= FILE_MAX ? "La file d'attente est pleine." : '';
    return `<div class="two"><section class="box"><h2>Sur l'enclume</h2>${f ? `<div class="face">${icone(f.slot, f.set, 3, f.type)}<p><b>${nomObjet({ ...f, plus: 0 })}</b><br>Reste <span id="freste"></span></p></div><div class="bar"><i id="fbar"></i></div>` : "<p>L'enclume est libre. Choisis un plan à forger.</p>"}
      ${S.file.length > 1 ? `<p><b>Ensuite :</b> ${S.file.slice(1).map((x) => nomObjet({ ...x, plus: 0 })).join(', ')}</p>` : ''}</section>
    <section class="box"><h2>Plans de forge</h2><label class="row"><b>Panoplie</b><select id="set" class="x">${[['Grandes panoplies', false], ['Petites panoplies, à mélanger', true]].map(([nom, p]) => `<optgroup label="${nom}">${SETS.map((s, i) => (!!s.petite === p && s.don < S.ouvert ? `<option value="${i}" ${i === set ? 'selected' : ''}>Panoplie ${s.n} (${connus(i)} sur ${s.slots.length})</option>` : '')).join('')}</optgroup>`).join('')}</select></label>
      <div class="g5">${SETS[set].slots.map((k) => [k, SLOTS[k]]).map(([k, s]) => bt('slot:' + k, `${icone(k, set, 2.5, k === 'arme' ? choix.type : undefined)}${s.n}<small>${S.plans[set + '-' + k] ? 'connu' : 'à trouver'}</small>`, { on: k === slot })).join('')}</div>
      ${slot === 'arme' ? `<div class="g3">${Object.entries(ARMES_TYPES).filter(([, y]) => y.forge).map(([k, y]) => bt('type:' + k, `${y.n}<small>${porteursDe(k)}</small>`, { on: k === choix.type })).join('')}</div><p class="soft">La forge ne fait ni les arcs ni les bâtons : ils s'achètent à la boutique.</p>` : ''}
      <h3>${nomPiece(slot, choix.type)} ${SETS[set].n}</h3>
      <div class="ln">${lignes(set, slot).map((st) => { const o = { set, slot, plus: 0 }; return `<span style="color:${STATS[st].c}">${nb(valeurLigne(o, st, 0))} à ${nb(valeurLigne(o, st, 1))}${STATS[st].u || ''} ${STATS[st].n.toLowerCase()}</span>`; }).join('')}</div>
      <p class="soft">${SETS[set].petite ? `Petite panoplie de ${SETS[set].slots.length} pièces, à mélanger avec une grande. ` : ''}Bonus par pièce portée en plus de la première : ${Object.entries(SETS[set].s).map(([s, v]) => `+${(v * BONUS_SET).toLocaleString('fr-FR')}${STATS[s].u || ''} ${STATS[s].n.toLowerCase()}`).join(', ')}.</p>
      ${tableQualite(set)}
      <p>Coût : ${coutDetail(cout)}</p>${pourquoi ? `<p class="no">${pourquoi}</p>` : ''}
      ${bt('forger', `Forger<small>${duree(tempsForge(set, slot))}</small>`, { c: 'go', off: pourquoi || !peutPayer(cout) })}</section>
    <section class="box"><h2>Améliorer la forge</h2>${Object.keys(AMELIOS).filter((k) => AMELIOS[k].g === 'forge').map(rangAmelio).join('')}<p class="li">Renforcement des pièces : jusqu'à <b class="or">+${plusMax()}</b>. Les boss gardent d'autres plans d'amélioration.</p></section></div>`;
  },
  stock() {
    const L = Object.values(S.objets).filter((o) => filtre === 'tout' || o.slot === filtre).map((o) => ({ o, h: porteur(o.id) })).sort((a, b) => (a.h >= 0) - (b.h >= 0) || SETS[b.o.set].rang - SETS[a.o.set].rang || jetMoyen(b.o) - jetMoyen(a.o));
    const nLibres = libres().length, r = S.rachat;
    return `<div class="two"><section class="box"><h2>Matériaux</h2>${choixLot(['1', '10', '100', 'tout'], 'Vendre par')}
      ${Object.keys(PRIX).filter((k) => enVente(k) || stock(k)).map((k) => { const n = lot === 'tout' ? stock(k) : Math.min(lot, stock(k)); return `<div class="li mat">${pastille(k)}<div><b>${maj(nomRes(k))}</b><small class="soft">${nb(prixVente(k))} or l'unité</small></div><b class="qte">${nb(stock(k))}</b>${bt('vendre:' + k, n ? `Vendre ${nb(n)}<small>+${nb(n * prixVente(k))} or</small>` : 'Vendre', { off: !n })}</div>`; }).join('')}
      <div class="li mat">${pastille('essence')}<div><b>Essence</b><small class="soft">Sert à retremper, vient des pièces fondues</small></div><b class="qte">${nb(S.essence)}</b></div></section>
    <section class="box"><h2>Équipements</h2><p>${pl(nLibres, 'pièce')} disponible${nLibres > 1 ? 's' : ''}, ${Object.keys(S.objets).length - nLibres} portée${Object.keys(S.objets).length - nLibres > 1 ? 's' : ''}</p>
      <div class="g3">${[['tout', 'Tout'], ...Object.entries(SLOTS).map(([k, v]) => [k, v.n])].map(([k, n]) => bt('filtre:' + k, n, { on: filtre === k })).join('')}</div>
      ${r ? `<div class="row li"><p class="x">Dernière vente : ${nomObjet(r.o)}</p>${bt('racheter', `Annuler la vente<small>${nb(r.prix)} or</small>`, { off: S.or < r.prix })}</div>` : ''}
      ${L.map(({ o, h }) => `<div class="li obj">${icone(o.slot, o.set, 2.5, o.type)}<div><b>${nomObjet(o)}</b>${lignesObjet(o)}<small>Qualité ${qualite(o)}${h >= 0 ? `, sur ${def(h).n}` : ''}</small></div>${h >= 0 ? bt(`gear:${h}:${o.slot}`, 'Voir') : `<div class="duo">${bt('vendreobj:' + o.id, `Vendre<small>+${nb(prixObjet(o))} or</small>`)}${bt('fondre:' + o.id, `Fondre<small>${coutTxt(Object.fromEntries(Object.entries(gainFonte(o)).filter(([, v]) => v)))}</small>`)}</div>`}</div>`).join('') || '<p>Rien ici. Forge une pièce pour commencer.</p>'}</section></div>`;
  },
  boutique() {
    const sets = SETS.slice(0, GRANDES).map((_, i) => i).filter(armeDebloquee).reverse(), porte = (k) => S.heros.some((_, h) => def(h).arme === k), types = [...TYPES_VENDUS].sort((a, b) => porte(b) - porte(a));
    const article = (type, set) => { const j = S.boutique.armes[type][set], o = { set, slot: 'arme', type, plus: 0, ...j }; return `<div class="li obj">${icone('arme', set, 2.5, type)}<div><b>${nomObjet(o)}</b>${j ? `${lignesObjet(o)}<small>Qualité ${qualite(o)}</small>` : '<br><span class="soft">Vendu, attends le prochain arrivage</span>'}</div>${j ? bt(`arme:${type}:${set}`, `Acheter<small>${nb(PRIX_ARME[set])} or</small>`, { off: S.or < PRIX_ARME[set], c: 'go' }) : ''}</div>`; };
    return `<section class="box"><div class="face">${img(heros(MARCHAND), 5)}<div><h2>La boutique</h2><p>« Tout est là, sans risquer ta guilde. Forcément, ça se paie. »</p><p>Tu as <b class="or">${nb(S.or)} or</b>. Nouvel arrivage d'armes dans <span data-arrivage></span>.</p></div></div></section>
    <div class="two"><div class="pile">${types.map((type) => `<section class="box"><h2>${ARMES_TYPES[type].n}s</h2><p class="soft">${maj(porteursDe(type))}. Impossible à forger. Bats un boss pour voir arriver l'arme de sa panoplie.</p>${sets.map((set) => article(type, set)).join('')}</section>`).join('')}</div>
    <section class="box"><h2>Matériaux</h2>${choixLot(['1', '10', '100'], 'Acheter par')}<p class="soft">D'autres matériaux arrivent quand tu découvres de nouveaux donjons.</p>
      ${Object.keys(PRIX).filter(enVente).map((k) => { const n = lotAchat(k); return `<div class="li mat">${pastille(k)}<div><b>${maj(nomRes(k))}</b><small class="soft">${nb(PRIX[k])} or l'unité</small></div><span class="qte soft">stock ${nb(stock(k))}</span>${bt('acheter:' + k, `Acheter ${n}<small>${nb(n * PRIX[k])} or</small>`, { off: S.or < n * PRIX[k] })}</div>`; }).join('')}</section></div>`;
  },
  donjons() {
    const d = S.sel, D = DONJONS[d]; S.equipe = S.equipe.filter((h) => !enRoute(h)); S.selM = Math.min(S.selM, S.menace[d]);
    const m = S.selM, f = force(S.equipe, d, m), plein = S.exp.length >= expMax(), manque = plansManquants(d);
    const pourquoi = plein ? (am('cartes') ? 'Toutes tes expéditions sont en cours.' : "Une expédition est déjà en cours. Améliore la salle des cartes, dans l'onglet Guilde, pour en lancer plusieurs en même temps.") : !S.equipe.length ? 'Choisis au moins un aventurier.' : '';
    const table = tableButin(d, m, f.butin || 0, niveauMoyen(S.equipe)), petits = petitsManquants(d);
    const sv = seuilsDe(d, m), k = (1 + 0.6 * m) * (1 + bonusCodex(d, 'butin'));
    return `${S.exp.length ? `<section class="box"><h2>En cours</h2>${S.exp.map((e, i) => `<div class="li"><div class="row"><p class="x"><b>${DONJONS[e.d].n}</b>${e.m ? `, menace ${e.m}` : ''}, retour dans <span data-reste="${i}"></span><br>${pct(e.chance)} de réussite</p>${bt('boucle:' + i, `Enchaîner : ${e.boucle ? 'oui' : 'non'}`, { on: e.boucle })}</div><canvas class="run" data-run="${i}" width="180" height="50" style="margin-top:10px" role="img" aria-label="L'équipe avance dans le donjon"></canvas></div>`).join('')}</section>` : ''}
    <div class="two"><section class="box"><h2>Donjons</h2>${DONJONS.map((x, i) => i < S.ouvert ? bt('dj:' + i, `${img(sprite(MONSTRES[x.mob]), 2.5)}<span>${x.n}<small>Niveau conseillé ${x.niv}, ${duree(x.dur)}, ${pl(S.victoires[i] || 0, 'victoire')}</small></span>`, { c: 'dj', on: i === d }) : i === S.ouvert ? bt('', `???<small>Bats ${DONJONS[i - 1].boss} pour le trouver</small>`, { off: 1 }) : '').join('')}</section>
    <section class="box"><div class="face">${img(sprite(MONSTRES[D.mob]), 4)}<div><h2>${D.n}</h2><p>${infosMonstre(d)}</p></div></div>
      ${S.menace[d] ? `<div><h3>Menace</h3><p class="soft">Plus dur, mais plus de butin et d'expérience.</p><div class="g5" style="margin-top:6px">${Array.from({ length: S.menace[d] + 1 }, (_, i) => bt('menace:' + i, i || 'Normal', { on: i === m })).join('')}</div></div>` : ''}
      <div><h3>Équipe (${EQUIPE_MAX} au maximum)</h3><div class="g3" style="margin-top:6px">${S.heros.map((x, h) => bt('eq:' + h, `${img(portrait(h), 2.5)}${def(h).n}<small>${enRoute(h) ? 'en donjon' : maj(def(h).job) + ' ' + x.niv}</small>`, { on: S.equipe.includes(h), off: enRoute(h) })).join('')}</div></div>
      ${Object.keys(sv).length ? `<div><h3>Indispensable, en moyenne dans l'équipe</h3>${Object.entries(sv).map(([s, v]) => { const x = f.seuils.find((y) => y.s === s); return `<p>${STATS[s].n} : ${x ? `<b class="${x.ok ? 'ok' : 'no'}">${x.a}</b> sur ` : ''}${v}${STATS[s].u || ''}${x && !x.ok ? ' <span class="no">(insuffisant)</span>' : ''}</p>`; }).join('')}</div>` : ''}
      ${S.equipe.length ? `<div>${f.detail.map((x) => `<p>${def(x.h).n} : ${nb(x.mob.v)} dégâts${palier(d, 'faible') ? ' ' + stEl(x.mob.e) : ''}${!palier(d, 'boss') || x.mob.e === x.boss.e && Math.round(x.mob.v) === Math.round(x.boss.v) ? '' : `, ${nb(x.boss.v)} ${stEl(x.boss.e)} contre le boss`}. Encaisse ${nb(x.pv)}</p>`).join('')}</div>
      <p>Force <b class="or">${nb(f.r * 100)}</b> (105 pour réussir à coup sûr)<br>Réussite <b class="or">${pct(f.chance)}</b>, durée <b class="or">${duree(f.dur)}</b></p>` : ''}
      ${S.equipe.length ? bt('vite', "Équiper vite toute l'équipe<small>avec le meilleur du stock pour ce donjon</small>") : ''}
      <details id="butin" ${butinOuvert ? 'open' : ''}><summary>Butin : ${nb(D.or * k * (1 + 0.1 * am('comptoir')))} or et ${table.length} matériaux possibles</summary>
        <p class="soft">Chance par monstre tué, ${D.tues} monstres par victoire. Les butins rares, en jaune, montent avec la forge, la guilde et le niveau de l'équipe : ×${bonusRare(niveauMoyen(S.equipe)).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} en ce moment.</p>
        ${table.map((x) => `<div class="drop">${pastille(x.k)}<span>${maj(nomRes(x.k))}</span><b class="${x.base < RARE ? 'or' : ''}">${chance(x.p)}</b></div>`).join('')}</details>
      <p>${maj(D.boss)} : ${manque.length ? `il reste ${pl(manque.length, 'plan')} de la panoplie ${SETS[d + 1].n} (${pct(chancePlan(d, f.butin))} de chance par victoire)` : `panoplie ${SETS[d + 1].n} complète`}${S.plansPlus[d] ? '' : `${manque.length ? ', et' : ', il reste'} un plan d'amélioration`}.<br>Les monstres : ${petits.length ? `il reste ${pl(petits.length, 'plan')} de la petite panoplie ${SETS[GRANDES + d].n} (${pct(chancePlan(d, f.butin) * PART_PETITE)} par victoire)` : `petite panoplie ${SETS[GRANDES + d].n} complète`}.</p>
      ${pourquoi ? `<p class="no">${pourquoi}</p>` : ''}<div class="row">${bt('partir:1', 'Envoyer et enchaîner', { c: 'go x', off: pourquoi })}${bt('partir:0', 'Envoyer une fois', { c: 'x', off: pourquoi })}</div></section></div>`;
  },
  heros() {
    const h = fiche, H = S.heros[h], D = def(h), st = statsHeros(h), gear = Object.fromEntries(Object.entries(H.gear).map(([s, id]) => [s, S.objets[id]])), bs = bonusSet(gear), c = coutReset(h), dep = Object.values(H.alloc).some((v) => v);
    return `<div class="g3">${S.heros.map((x, i) => bt('fiche:' + i, `${img(portrait(i), 2.5)}${def(i).n}<small>${maj(def(i).job)} ${x.niv}${x.pts ? `, ${pl(x.pts, 'point')}` : ''}</small>`, { on: i === h })).join('')}</div>
    <div class="two"><section class="box"><div class="face">${img(portrait(h), 5)}<div><h2>${D.n}</h2><p>${maj(D.job)}, niveau ${H.niv}${enRoute(h) ? ', en donjon' : ''}<br>Ne porte que ${ARMES_TYPES[D.arme].pluriel}. Classe : ${CLASSES[D.classe].passif}<br>${D.talent === 'aucun' ? '' : `<span class="or">${TALENTS[D.talent].n}</span><br>`}Élément favori : ${stEl(D.el)} (+25 % de dégâts)</p></div></div>
      <div><p>Expérience ${nb(H.xp)} sur ${nb(xpPour(H.niv))}</p><div class="bar"><i style="width:${H.xp / xpPour(H.niv) * 100}%"></i></div></div>
      <div class="st">${Object.entries(STATS).map(([k, s]) => `<div><span style="color:${s.c}">${s.n}</span><b>${nb(st[k])}${s.u || ''}</b></div>`).join('')}</div>
      <h3>Points à répartir : <span class="or">${H.pts}</span></h3><div class="pt">${Object.entries(POINT).map(([k, v]) => bt('pt:' + k, `${STATS[k].n}<small>+${v.toLocaleString('fr-FR')} par point (${H.alloc[k] || 0})</small>`, { off: !H.pts })).join('')}</div>
      <div class="row">${bt('pas', `Placer par ${pas}`, {})}${bt('redis', `Tout redistribuer<small>${coutTxt(c)}</small>`, { off: !dep || !peutPayer(c) })}</div>
      <div class="li">${bt('renvoyer:' + h, `Renvoyer ${D.n}`, { off: !peutRenvoyer() })}${peutRenvoyer() ? '' : `<small class="soft">${S.exp.length ? "Impossible tant qu'une équipe est en donjon." : 'La guilde garde au moins deux aventuriers.'}</small>`}</div></section>
    <section class="box"><h2>Équipement</h2><label class="row"><b>Pour</b><select id="pour" class="x">${DONJONS.slice(0, S.ouvert).map((x, i) => `<option value="${i}" ${i === S.sel ? 'selected' : ''}>${x.n}</option>`).join('')}</select></label>${bt('vite:' + h, 'Équipement rapide<small>met la meilleure tenue du stock pour ce donjon</small>', { c: 'go' })}${message ? `<p class="ok" role="status">${message}</p>` : ''}<p class="soft">Un changement fait pendant une expédition compte au prochain départ.</p>${Object.keys(SLOTS).map((s) => { const o = gear[s]; return `<div class="li obj">${o ? icone(s, o.set, 2.5, o.type) : img(sprite(s === 'arme' && D.arme !== 'epee' ? ARMES[D.arme] : OBJETS[s], { c: '#3f7376', d: '#2f5f62', w: '#3f7376', y: '#3f7376', Y: '#2f5f62', i: '#3f7376', b: '#2f5f62', f: '#2f5f62' }), s === 'arme' && D.arme !== 'epee' ? 3.4 : 2.5)}<div>${o ? `<b>${nomObjet(o)}</b>${lignesObjet(o)}` : `<b>${nomPiece(s, D.arme)}</b><br><span class="soft">Rien d'équipé</span>`}</div>${bt(`gear:${h}:${s}`, 'Changer')}</div>`; }).join('')}
      ${bt('nu:' + h, 'Tout retirer', { off: !Object.keys(H.gear).length })}${Object.entries(bs.n).filter(([, n]) => n > 1).map(([set, n]) => `<p class="li"><b>Panoplie ${SETS[set].n}, ${n} pièces :</b> ${Object.entries(SETS[set].s).map(([s, v]) => stTxt(s, v * BONUS_SET * (n - 1))).join(', ')}</p>`).join('')}</section></div>`;
  },
  codex() {
    return `<p>Plus tes aventuriers tuent un monstre, mieux la guilde le connaît. Un échec compte aussi, mais pour moins.</p><div class="two">${DONJONS.map((D, d) => {
      if (d >= S.ouvert) return `<section class="box"><div class="face">${img(sprite(MONSTRES[D.mob], OMBRE), 4)}<div><h2>???</h2><p class="soft">Monstre jamais rencontré</p></div></div></section>`;
      const n = S.codex[d], suite = PALIERS.find((p) => n < p.n && !(p.id && palier(d, p.id))), sv = Object.entries(D.seuils);
      return `<section class="box"><div class="face">${img(sprite(MONSTRES[D.mob]), 4)}<div><h2>${D.nom}</h2><p><b class="or">${nb(n)}</b> tué${n > 1 ? 's' : ''}</p></div></div>
        ${suite ? `<div><p>Prochain palier : ${nb(suite.n)}</p><div class="bar"><i style="width:${n / suite.n * 100}%"></i></div></div>` : '<p class="ok">Tout est connu sur ce monstre.</p>'}
        <p>${infosMonstre(d)}</p>
        <div>${PALIERS.map((p) => { const ok = p.id ? palier(d, p.id) : n >= p.n; return `<div class="pal ${ok ? 'ok' : 'soft'}"><span>${p.t}</span><span>${ok ? 'acquis' : nb(p.n)}</span></div>`; }).join('')}</div>
        <div class="li"><h3>${D.n}</h3><p>Durée ${duree(D.dur)}, niveau conseillé ${D.niv}, ${D.tues} monstres par victoire<br>${sv.length ? 'Indispensable : ' + sv.map(([s, v]) => stTxt(s, v)).join(', ') : 'Aucune statistique indispensable'}<br>Panoplies : ${SETS[d + 1].n} (${connus(d + 1)} sur 5), ${SETS[GRANDES + d].n} (${connus(GRANDES + d)} sur ${SETS[GRANDES + d].slots.length})<br>Butin par monstre : ${tableButin(d).map((x) => `${nomRes(x.k)} ${chance(x.base)}`).join(', ')}</p></div></section>`;
    }).join('')}</div>`;
  },
  guilde() {
    const n = S.heros.length, L = lits(), R = S.recrues;
    const candidat = (c, i) => { const cl = CLASSES[c.def.classe], q = prixCandidat(c), T = TALENTS[c.def.talent]; return `<div class="li obj large">${img(heros({ habit: HABITS[c.def.classe], ...c.def, arme: cl.arme, coiffe: cl.coiffe }), 3)}<div><b>${c.def.n}</b>, ${cl.n[c.def.f ? 1 : 0]} niveau ${c.niv}<small>Porte ${ARMES_TYPES[cl.arme].pluriel}, élément favori : ${stEl(c.def.el)}<br>${cl.passif}<br><span style="color:${QUALITES[T.rang + 1].c}">${T.n}</span></small></div>${bt('recruter:' + i, `Recruter<small>${nb(q)} or</small>`, { c: 'go', off: n >= L || S.or < q })}</div>`; };
    return `<div class="two"><section class="box"><h2>Recrutement</h2>${!am('bureau') ? `<p>Ouvre un bureau de recrutement pour faire venir de nouveaux aventuriers. La guilde a ${n} aventuriers pour ${L} lits.</p>${bt('am:bureau', `Ouvrir le bureau<small>${coutTxt(AMELIOS.bureau.cout(0))}</small>`, { c: 'go', off: !peutPayer(AMELIOS.bureau.cout(0)) })}`
      : `<p><b class="${n < L ? 'ok' : 'no'}">${n}</b> aventuriers pour ${L} lits.${n >= L ? ' Agrandis le dortoir pour recruter.' : ''}<br><span class="soft">Nouveaux candidats dans <span data-candidats></span>.</span></p>${R.liste.map(candidat).join('') || '<p>Plus personne pour le moment.</p>'}`}</section>
    <section class="box"><h2>Améliorer la guilde</h2>${Object.keys(AMELIOS).filter((k) => AMELIOS[k].g === 'guilde' && (k !== 'bureau' || am(k))).map(rangAmelio).join('')}</section></div>`;
  },
};
const inconnu = (n) => `<span class="soft">inconnu (${nb(n)} à tuer)</span>`;
const infosMonstre = (d) => {
  const D = DONJONS[d], f = palier(d, 'faible'), b = palier(d, 'boss'), reste = (id) => PALIERS.find((p) => p.id === id).n - S.codex[d];
  return `Les monstres craignent : ${f ? stEl(D.faible) : inconnu(reste('faible'))}<br>${maj(D.boss)} craint : ${b ? stEl(D.faibleBoss) : inconnu(reste('boss'))}<br>Résistance : ${b ? (D.resiste ? stEl(D.resiste) : 'aucune') : inconnu(reste('boss'))}<br>Attaque reçue : ${stEl(D.att)}`;
};
const OMBRE = Object.fromEntries(Object.keys(PAL).map((k) => [k, '#0c2a2e']));
const MARCHAND = { cheveux: '#8b8f9c', habit: ['#7b4a8c', '#4f2d63'], barbe: 1, sansArme: 1 };
const COULEURS = { fer: '#b7bcc8', acier: '#dcecf2', mithril: '#7ff0c0', adamant: '#d58cff', orichalque: '#ffb347', essence: '#ffd95a' };
['#f0a3a0', '#c9d86a', '#fdf6e3', '#7ff0c0', '#a8e6ea', '#7b4a8c', '#e8d8b0', '#7fd6e8', '#5f8fd8', '#a08070', '#5a3a7c', '#ff7b2e', '#e0c890', '#3e9c74', '#4f6fd0', '#4a3f66',
  '#a5673a', '#4a4656', '#d8a0c0', '#c98f2c', '#e2455a', '#8f7bff', '#c8f4ff', '#fff3a0', '#ff4f6a'].forEach((c, i) => { COULEURS['mat' + i] = c; });
const chance = (p) => p.toLocaleString('fr-FR', { maximumFractionDigits: p < 1 ? 2 : p < 10 ? 1 : 0 }) + ' %';
/* Lingot pour les métaux, gemme ronde pour le reste */
const LINGOT = ['...oooooooo.', '..occcccccwo', '.occccccccdo', 'occcccccccdo', 'oddddddddddo', 'oddddddddddo', '.oooooooooo.'], GOUTTE = ['...oooo...', '..occcco..', '.occwccdo.', 'occwcccddo', 'occccccddo', 'occcccdddo', '.occcdddo.', '..oddddo..', '...oooo...'];
const pastille = (k) => { const c = COULEURS[k]; return img(sprite(METAUX[k] ? LINGOT : GOUTTE, { c, d: assombrir(c) }), 3); };
const assombrir = (c) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.68).toString(16).padStart(2, '0')).join('');
const lotAchat = () => (lot === 'tout' ? 100 : lot);
const choixLot = (l, t) => `<div class="row"><b>${t}</b>${l.map((n) => bt('lot:' + n, n, { on: String(l.includes('tout') ? lot : lotAchat()) === n })).join('')}</div>`;
const stEl = (e) => `<b style="color:${STATS[e].c}">${e === 'agilite' ? 'air (agilité)' : STATS[e].n.toLowerCase()}</b>`;
let pas = 1;

function conseil() {
  const nu = S.heros.findIndex((x, h) => !x.gear.arme && !ARMES_TYPES[def(h).arme].forge && !libres('arme').some((o) => peutPorter(h, o)));
  if (nu >= 0 && S.or >= PRIX_ARME[0]) return `${def(nu).n} n'a pas d'arme : achète-lui ${def(nu).arme === 'arc' ? 'un arc' : 'un bâton'} à la boutique.`;
  if (!am('bureau') && S.victoires[0] && peutPayer(AMELIOS.bureau.cout(0))) return 'Tu peux ouvrir le bureau de recrutement, dans Guilde.';
  if (am('bureau') && S.heros.length < lits() && S.recrues.liste.some((c) => S.or >= prixCandidat(c))) return 'Un lit est libre et tu peux payer une recrue, dans Guilde.';
  if (S.heros.some((h) => h.pts)) return 'Des points de caractéristiques attendent dans Aventuriers.';
  if (!S.exp.length) return !Object.keys(S.objets).length && !S.file.length ? "Commence ici : forge un marteau de l'apprenti pour Brune, les rats craignent le feu." : "Personne n'est en donjon. Envoie une équipe depuis l'onglet Donjons.";
  if (!S.file.length && S.heros.some((h) => Object.keys(SLOTS).some((s) => !h.gear[s] && forgeable(0, s))) && S.metal.fer >= 8) return "L'enclume est libre et il manque des pièces à tes aventuriers.";
  if (Object.keys(AMELIOS).some((k) => am(k) < AMELIOS[k].max && peutPayer(AMELIOS[k].cout(am(k))))) return 'Tu peux payer une amélioration de la forge ou de la guilde.';
  return S.victoires[DONJONS.length - 1] ? 'Le Seigneur du néant est vaincu ! Reste à dompter les menaces.' : `Objectif : vaincre ${DONJONS[S.ouvert - 1].boss}, dans ${min1(DONJONS[S.ouvert - 1].n)}.`;
}
function afficher() {
  sauver(); const act = document.activeElement, foc = act && act.dataset && act.dataset.a;
  $('res').innerHTML = `<span><b>${nb(S.or)}</b> or</span>` + MK.filter((m, i) => i <= am('foyer') || S.metal[m]).map((m) => `<span><b>${nb(S.metal[m])}</b> ${m}</span>`).join('') + (S.essence ? `<span><b>${nb(S.essence)}</b> essence</span>` : '');
  $('tabs').innerHTML = Object.entries(ONGLETS).map(([k, n]) => `<button data-a="onglet:${k}" ${onglet === k ? 'aria-current="page"' : ''}>${n}</button>`).join('');
  $('hint').textContent = conseil(); $('view').innerHTML = ECRANS[onglet](); $('jl').innerHTML = S.journal.map((l) => `<li>${l}</li>`).join('') || "<li>Rien pour l'instant.</li>";
  if (foc && !dlg.open) { const b = document.querySelector(`[data-a="${foc}"]`); if (b) b.focus({ preventScroll: true }); }
  vivant();
}

/* ---------- Animations sur canvas ---------- */
const calme = matchMedia('(prefers-reduced-motion:reduce)');
const bruit = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return v - Math.floor(v); };
function rect(x, c, a, b, l, h) { x.fillStyle = c; x.fillRect(a, b, l, h); }
function dessinerForge(t) {
  const x = $('scene').getContext('2d'), k = calme.matches ? 0 : Math.floor(t / 130), actif = S.file.length > 0;
  rect(x, '#1d5257', 0, 0, 216, 64);
  for (let j = 0; j < 7; j++) for (let i = -1; i < 14; i++) { const a = i * 16 + (j % 2) * 8, r = bruit(i, j); if (r > 0.45) rect(x, r > 0.75 ? '#246166' : '#194a4f', a, j * 7, 15, 6); }
  rect(x, '#4a2f20', 0, 0, 216, 4); rect(x, '#6b4226', 0, 1, 216, 1); [[70, 4], [206, 4]].forEach(([a, b]) => { rect(x, '#4a2f20', a, b, 5, 46); rect(x, '#6b4226', a, b, 2, 46); });
  rect(x, '#5b3a26', 0, 50, 216, 14); for (let i = 0; i < 9; i++) rect(x, '#472a1a', i * 26 + 6, 50, 1, 14); rect(x, '#7d5535', 0, 50, 216, 1);
  /* fenêtre sur le donjon */
  rect(x, '#4a2f20', 118, 8, 40, 24); rect(x, '#8fd3e2', 120, 10, 36, 20); rect(x, '#fdf6e3', 146, 12, 5, 5); rect(x, '#4f8ea6', 120, 22, 36, 8);
  for (let i = 0; i < 36; i++) { const h = Math.max(8 - Math.abs(i - 8), 15 - Math.abs(i - 20) * 1.1, 9 - Math.abs(i - 32), 3); rect(x, '#356f7a', 120 + i, 30 - h, 1, h); if (h > 11) rect(x, '#fdf6e3', 120 + i, 30 - h, 1, h - 11); }
  rect(x, '#4a2f20', 137, 10, 2, 20);
  /* bannière */
  rect(x, '#c2432a', 178, 6, 16, 20); rect(x, '#ffd95a', 178, 6, 16, 2); rect(x, '#1d5257', 184, 23, 4, 3); rect(x, '#ffd95a', 183, 11, 6, 3); rect(x, '#ffd95a', 185, 14, 2, 6);
  /* outils au mur */
  [['epee', 78], ['marteau', 87], ['lance', 97]].forEach(([a, p]) => x.drawImage(sprite(ARMES[a], { c: '#c4ccd6', d: '#7f8a9c' }), p, 10));
  /* foyer */
  rect(x, '#565b6b', 16, 4, 16, 16); rect(x, '#747a8c', 16, 4, 4, 16); rect(x, '#565b6b', 6, 20, 38, 32); rect(x, '#8b8f9c', 4, 18, 42, 4); rect(x, '#747a8c', 6, 22, 5, 30); rect(x, '#1c1420', 12, 28, 26, 24); rect(x, '#8b8f9c', 4, 51, 42, 3);
  const haut = actif ? 17 : 7;
  for (let i = 0; i < 24; i++) { const c = 1 - Math.abs(i - 11.5) / 13, h = Math.max(1, haut * c * (0.6 + 0.6 * bruit(i, k))); rect(x, '#d9402f', 13 + i, 51 - h, 1, h); rect(x, '#ff7b2e', 13 + i, 51 - h * 0.7, 1, h * 0.7); rect(x, '#ffd95a', 13 + i, 51 - h * 0.35, 1, h * 0.35); }
  x.globalAlpha = actif ? 0.13 : 0.06; rect(x, '#ff9a4d', 0, 16, 74, 48); rect(x, '#ff9a4d', 0, 26, 60, 38); x.globalAlpha = 1;
  /* forgeron et enclume */
  const bas = actif && !calme.matches && t % 1300 > 650;
  x.drawImage(sprite(FORGERON), 48, 38);
  const X = 66, Y = 50; rect(x, '#1c1420', X - 1, Y - 1, 20, 5); rect(x, '#8b8f9c', X, Y, 18, 3); rect(x, '#c4ccd6', X, Y, 18, 1); rect(x, '#565b6b', X + 5, Y + 3, 8, 3); rect(x, '#565b6b', X + 3, Y + 6, 12, 2);
  if (actif) rect(x, bas ? '#fff3b0' : '#ff7b2e', X + 5, Y - 2, 9, 2);
  if (bas) { rect(x, '#fdf6e3', 60, 46, 5, 3); rect(x, '#6b4226', 64, 45, 9, 2); rect(x, '#1c1420', 71, 41, 7, 8); rect(x, '#8b8f9c', 72, 42, 5, 6); } else { rect(x, '#fdf6e3', 61, 42, 3, 6); rect(x, '#6b4226', 63, 33, 2, 10); rect(x, '#1c1420', 60, 28, 9, 7); rect(x, '#8b8f9c', 61, 29, 7, 5); }
  if (bas && t % 1300 < 900) for (let i = 0; i < 9; i++) { const u = (t % 1300 - 650) / 200 + 0.3, g = Math.floor(t / 1300) % 89; rect(x, i % 2 ? '#ffd95a' : '#ff7b2e', X + 9 + (bruit(i, g) - 0.5) * 30 * u, Y - 3 - bruit(i + 9, g) * 16 * u, 1, 1); }
  /* aventuriers présents */
  const presents = S.heros.map((_, h) => h).filter((h) => !enRoute(h)), ecart = Math.min(20, 104 / Math.max(1, presents.length - 1));
  presents.forEach((h, i) => { x.drawImage(portrait(h), Math.round(90 + i * ecart), 40 + (i % 2) * 4 - (!calme.matches && Math.floor(t / 420 + h * 1.7) % 4 === 0 ? 1 : 0)); });
}
const DECOR = { rat: ['#4d4a35', '#625e45'], gobelin: ['#46572f', '#5d7340'], os: ['#3a4560', '#4c5a7a'], gelee: ['#2b4f48', '#3a6a5f'], loup: ['#2f5a63', '#437a82'], araignee: ['#4b2f56', '#63406f'], orc: ['#5c4630', '#7a5e40'], spectre: ['#2c4a5c', '#3e6478'], triton: ['#1f4f73', '#2c6b96'], golem: ['#5a4238', '#76584a'], chauvesouris: ['#3a2440', '#523458'], salamandre: ['#6b2a20', '#8f3c28'], momie: ['#7a5f34', '#9a7a46'], dragon: ['#5a1f2c', '#7d2f36'], oeil: ['#1c2f5a', '#2b4478'], demon: ['#2c1c2c', '#472a40'] };
const COURONNE_X = { rat: 3, loup: 3, salamandre: 3, dragon: 6 }; /* les monstres de profil ont la tête à gauche */
function dessinerRun(cv, e, t) {
  const x = cv.getContext('2d'), p = Math.min(0.999, (t - e.debut) / (e.fin - e.debut)), D = DONJONS[e.d], [a, b] = DECOR[D.mob], L = 180, HT = 50;
  const salle = Math.floor(p * 5), u = p * 5 - salle, marche = u < 0.25, boss = salle === 4, pas2 = calme.matches ? 0 : Math.floor(t / 180), dec = Math.round((salle + Math.min(1, u / 0.25)) * 90);
  rect(x, a, 0, 0, L, HT);
  for (let j = 0; j < 5; j++) for (let i = -1; i < 14; i++) { const o = i * 16 + (j % 2) * 8 - (dec % 16), r = bruit(i + Math.floor(dec / 16), j + e.d * 7); if (r > 0.5) rect(x, b, o, j * 8, 15, 7); }
  rect(x, '#1c1420', 0, 42, L, 8); rect(x, b, 0, 42, L, 1);
  for (let i = 0; i < 3; i++) { const o = i * 90 + 40 - (dec % 90); rect(x, '#6b4226', o, 14, 2, 8); rect(x, '#ff7b2e', o - 1, 10 + (pas2 + i) % 2, 4, 4); rect(x, '#ffd95a', o, 11 + (pas2 + i) % 2, 2, 3); }
  const tour = Math.floor(t / 450) % (e.equipe.length + 1), frappe = !marche && !calme.matches && t % 450 < 180;
  e.equipe.forEach((h, i) => x.drawImage(portrait(h), 6 + (e.equipe.length - 1 - i) * 21 + (frappe && tour === i ? 7 : 0), 27 - (marche && (pas2 + i) % 2 ? 1 : 0)));
  const M = sprite(MONSTRES[D.mob], {}, true), z = boss ? 2 : 1, n = boss ? 1 : 2, app = marche ? Math.round((1 - u / 0.25) * 90) : 0;
  x.imageSmoothingEnabled = false;
  for (let i = 0; i < n; i++) {
    if (!boss && i === 1 && u > 0.6) continue;
    const mx = (boss ? 112 : 104 + i * 30) + app - (frappe && tour === e.equipe.length ? 7 : 0) + (frappe && tour < e.equipe.length && i === 0 ? 2 : 0), my = 45 - M.height * z;
    x.drawImage(M, mx, my, M.width * z, M.height * z); if (boss) x.drawImage(sprite(COURONNE), mx + (COURONNE_X[D.mob] || 12), Math.max(0, my - 3));
  }
  if (!marche) { const v = 1 - (u - 0.25) / 0.75; rect(x, '#1c1420', 108, 2, 52, 4); rect(x, '#ff7b6a', 109, 3, Math.max(0, 50 * v), 2); }
  for (let i = 0; i < 5; i++) rect(x, i < salle ? '#9df0b8' : i === salle ? '#ffd95a' : '#1c1420', 6 + i * 6, 3, 4, 3);
}
/* Seulement ce qui bouge, pour ne pas gêner les clics. */
function vivant() {
  const t = Date.now(), f = S.file[0]; dessinerForge(t);
  if (f && $('fbar')) { $('fbar').style.width = f.fait / f.besoin * 100 + '%'; $('freste').textContent = duree(f.besoin - f.fait); }
  document.querySelectorAll('[data-reste]').forEach((e) => { const x = S.exp[e.dataset.reste]; if (x) e.textContent = duree(x.fin - t); });
  document.querySelectorAll('[data-candidats]').forEach((e) => { e.textContent = duree(S.recrues.fin - t); });
  document.querySelectorAll('[data-arrivage]').forEach((e) => { e.textContent = duree(S.boutique.fin - t); });
  document.querySelectorAll('[data-run]').forEach((c) => { const e = S.exp[c.dataset.run]; if (e) dessinerRun(c, e, t); });
}

/* ---------- Fenêtres ---------- */
function ouvrir(h) { dlg.innerHTML = `<div class="in">${h}</div>`; if (!dlg.open) dlg.showModal(); }
function fenetreObjet(h, slot) {
  const H = S.heros[h], o = S.objets[H.gear[slot]], d = S.sel, eq = S.equipe.includes(h) ? S.equipe : [h];
  const gear = Object.fromEntries(Object.entries(H.gear).map(([s, id]) => [s, S.objets[id]])), f0 = force(eq, d, S.selM);
  const effet = (n) => {
    const f = force(eq, d, S.selM, { [h]: statsHeros(h, { ...gear, [slot]: n }) }), manque = f.seuils.filter((s) => !s.ok).map((s) => STATS[s.s].n.toLowerCase()), mieux = Math.abs(f.r - f0.r) > 0.001 ? f.r > f0.r : f.brute >= f0.brute;
    return { v: f.r * 1000 + f.brute, t: `<span class="${mieux ? 'ok' : 'no'}">Force ${nb(f0.r * 100)} → ${nb(f.r * 100)}</span>${manque.length ? `<small class="soft">Il manque encore : ${manque.join(', ')}</small>` : ''}` };
  };
  const c = o && o.plus < plusMax() && coutPlus(o), cr = o && coutRetrempe(o);
  ouvrir(`<h2>${nomPiece(slot, def(h).arme)} ${de(def(h).n)}</h2>${o ? `<div class="box"><div class="face">${icone(slot, o.set, 3, o.type)}<p><b>${nomObjet(o)}</b><br>Qualité ${qualite(o)}</p></div>
    ${Object.keys(o.jets).map((st) => `<div class="row"><span class="x">${stTxt(st, valeurLigne(o, st))} <small class="soft" style="display:inline">(de ${nb(valeurLigne(o, st, QUALITES[o.q].jets[0]))} à ${nb(valeurLigne(o, st, QUALITES[o.q].jets[1]))})</small></span>${bt(`retremper:${o.id}:${st}`, `Retremper<small>${coutTxt(cr)}</small>`, { off: !peutPayer(cr) })}</div>`).join('')}
    <p class="soft">Retremper relance une ligne au hasard, dans la fourchette de sa qualité : en mieux ou en pire. L'essence vient des pièces fondues.</p>
    <div class="row">${c ? bt('plus:' + o.id, `Renforcer à +${o.plus + 1}<small>${coutTxt(c)}</small>`, { c: 'go x', off: !peutPayer(c) }) : `<p class="x">Renforcée au maximum. Il faut un nouveau plan d'amélioration.</p>`}${bt('retirer:' + h + ':' + slot, 'Retirer')}</div>
    <div class="row">${o.q < QUALITES.length - 1 ? bt('sublimer:' + o.id, `Sublimer en ${QUALITES[o.q + 1].n}<small>1 éclat d'étoile (tu en as ${nb(stock(M.etoile))})</small>`, { c: 'x', off: !peutPayer(COUT_SUBLIME) }) : ''}${o.eveil ? '<b class="or x">Pièce éveillée, +20 % partout</b>' : bt('eveiller:' + o.id, `Éveiller, +20 % partout<small>1 cœur ancien (tu en as ${nb(stock(M.coeur))})</small>`, { c: 'x', off: !peutPayer(COUT_EVEIL) })}</div></div>` : "<p>Rien d'équipé.</p>"}
    <h3>Au stock, pour ${min1(DONJONS[d].n)}</h3>${libres(slot).filter((x) => peutPorter(h, x)).map((x) => ({ x, e: effet(x) })).sort((a, b) => b.e.v - a.e.v).map(({ x, e }) => `<div class="li obj">${icone(slot, x.set, 2.5, x.type)}<div><b>${nomObjet(x)}</b>${lignesObjet(x)}${e.t}</div>${bt(`mettre:${h}:${x.id}`, 'Équiper')}</div>`).join('') || `<p>Aucune autre pièce libre${slot === 'arme' ? ` parmi ${ARMES_TYPES[def(h).arme].pluriel.replace('des', 'les')}` : ''}.</p>`}${slot === 'arme' && !ARMES_TYPES[def(h).arme].forge ? bt('aller:boutique', 'Voir la boutique') : ''}${bt('fermer', 'Fermer')}`);
  fenetre = [h, slot];
}
let fenetre = null;
function rapport(R, ms) {
  if (!R.nb && !R.faits.length) return;
  ouvrir(`<h2>Pendant ton absence</h2><p>Durée : ${duree(ms)}.</p>${R.nb ? `<p>${pl(R.nb, 'expédition')}, dont ${R.victoires} réussie${R.victoires > 1 ? 's' : ''}.</p><p>Butin : <b class="or">${coutTxt(R.gains) || 'rien'}</b></p>` : ''}${R.plans.length ? `<p class="ok">Plans trouvés : ${R.plans.join(', ')}.</p>` : ''}${R.faits.length ? `<p>Pièces terminées : ${R.faits.join(', ')}.</p>` : ''}${bt('fermer', 'Reprendre le marteau', { c: 'go' })}`);
}
const HERO_INTRO = (i) => ({ habit: HABITS[HEROS[i].classe], ...HEROS[i], arme: CLASSES[HEROS[i].classe].arme });
const intro = () => ouvrir(`<h2>Bienvenue à la guilde</h2><div class="row">${img(sprite(FORGERON), 4)}${img(heros(HERO_INTRO(0)), 4)}${img(heros(HERO_INTRO(1)), 4)}</div><p>Tu es le nouveau forgeron. Brune et Éloi descendent dans les donjons avec ce que tu leur forges.</p><p><b>Lis le donjon.</b> Les monstres et leur boss craignent chacun un élément, attaquent avec un autre, et exigent parfois une statistique précise.</p><p><b>Remplis le codex.</b> Tuer des monstres révèle leurs faiblesses, puis donne des bonus contre eux.</p><p><b>Trouve les plans.</b> Les boss laissent tomber les plans des panoplies. Meilleure est ta forge, meilleures sont tes chances de sortir une belle qualité.</p><p><b>Respecte les classes.</b> Chaque aventurier ne porte que l'arme de sa classe. Éloi est archer : son arc s'achète à la boutique.</p><p><b>Laisse tourner.</b> Les expéditions et la forge continuent quand la page est fermée.</p>${bt('fermer', 'Allumer la forge', { c: 'go' })}`);

/* La partie est ouverte ailleurs : cet onglet s'arrête pour ne pas écraser l'autre. */
function pause() {
  gele = 'onglet'; fenetre = null;
  ouvrir(`<h2>Ta partie est ouverte ailleurs</h2><p>Un autre onglet joue cette partie. Celui-ci s'est arrêté pour ne rien effacer.</p>${bt('recharger', 'Reprendre ici', { c: 'go' })}`);
}
const illisible = () => { ouvrir(`<h2>Ta partie n'a pas pu être lue</h2><p>${copie ? "Rien n'est effacé : une copie est gardée dans ce navigateur." : "La copie de secours n'a pas pu être enregistrée : garde le texte ci-dessous avant de continuer."} Tu peux aussi copier ce texte et le mettre à l'abri.</p><textarea id="texte" readonly rows="5" aria-label="Texte de ta partie"></textarea><div class="row">${bt('recharger', 'Réessayer', { c: 'go x' })}${bt('neuve', 'Commencer une nouvelle partie', { c: 'x' })}</div>`); $('texte').value = vu; };

/* ---------- Clics ---------- */
const ACTIONS = {
  onglet: (k) => { onglet = k; }, slot: (k) => { choix.slot = k; }, type: (k) => { choix.type = k; }, forger: () => { lancerForge(choix.set, choix.slot, choix.type); },
  am: (k) => { const c = AMELIOS[k].cout(am(k)); if (!peutPayer(c)) return; payer(c); S.am[k] = am(k) + 1; noter(`${AMELIOS[k].n} : niveau ${am(k) + (AMELIOS[k].zero ? 0 : 1)}.`); if (k === 'bureau') garnirBureau(Date.now()); },
  recruter: (i) => { recruter(+i); },
  vite: (h) => {
    if (h === undefined) { S.equipe.forEach((x) => equiperVite(x, S.sel, S.selM)); return; }
    message = `${def(+h).n} porte ${equiperVite(+h, S.sel, S.selM) ? 'maintenant' : 'déjà'} la meilleure tenue pour ${min1(DONJONS[S.sel].n)}.`; return 3;
  },
  nu: (h) => { S.heros[h].gear = {}; },
  renvoyer: (h) => { ouvrir(`<h2>Renvoyer ${def(+h).n} ?</h2><p>Son niveau sera perdu. Son équipement retourne au stock.</p><div class="row">${bt('adieu:' + h, 'Renvoyer', { c: 'x' })}${bt('fermer', 'Garder', { c: 'go x' })}</div>`); return 1; },
  adieu: (h) => { renvoyer(+h); fiche = 0; dlg.close(); },
  sublimer: (id) => { sublimer(S.objets[id]); return 2; }, eveiller: (id) => { eveiller(S.objets[id]); return 2; },
  fondre: (id) => { const o = S.objets[id]; if (!o || porteur(+id) >= 0) return; Object.entries(gainFonte(o)).forEach(([k, v]) => ajouter(k, v)); delete S.objets[id]; },
  dj: (d) => { S.sel = +d; S.selM = 0; }, menace: (m) => { S.selM = +m; },
  eq: (h) => { h = +h; S.equipe = S.equipe.includes(h) ? S.equipe.filter((x) => x !== h) : [...S.equipe, h].slice(-EQUIPE_MAX); },
  partir: (b) => { if (S.exp.length < expMax() && S.equipe.length) partir(S.sel, S.selM, [...S.equipe], b === '1', Date.now()); },
  boucle: (i) => { S.exp[i].boucle = !S.exp[i].boucle; }, fiche: (h) => { fiche = +h; },
  pas: () => { pas = pas === 1 ? 5 : pas === 5 ? 25 : 1; },
  pt: (k) => { const H = S.heros[fiche], n = Math.min(pas, H.pts); H.pts -= n; H.alloc[k] = (H.alloc[k] || 0) + n; },
  redis: () => { const c = coutReset(fiche), H = S.heros[fiche]; if (!peutPayer(c)) return; payer(c); H.pts += Object.values(H.alloc).reduce((a, b) => a + b, 0); H.alloc = {}; },
  recharger: () => { location.reload(); return 1; }, neuve: () => { gele = ''; S.intro = 1; afficher(); intro(); return 1; },
  reset: () => { ouvrir(`<h2>Tout recommencer ?</h2><p>Ta partie en cours sera effacée.</p><div class="row">${bt('oui', 'Effacer', { c: 'x' })}${bt('fermer', 'Garder ma partie', { c: 'go x' })}</div>`); return 1; },
  oui: () => { S = nouvellePartie(); S.intro = 1; onglet = 'forge'; choix = { set: 0, slot: 'arme', type: 'marteau' }; fiche = 0; avancer(Date.now()); afficher(); intro(); return 1; },
  aller: (k) => { onglet = k; dlg.close(); }, lot: (n) => { lot = n === 'tout' ? 'tout' : +n; }, filtre: (k) => { filtre = k; },
  acheter: (k) => { acheter(k, lotAchat(k)); }, vendre: (k) => { vendre(k, lot === 'tout' ? stock(k) : lot); },
  vendreobj: (id) => { vendreObjet(id); }, racheter: () => { racheter(); }, arme: (type, s) => { acheterArme(type, +s); },
  fermer: () => { dlg.close(); return 1; },
  gear: (h, s) => { fenetreObjet(+h, s); return 1; },
  plus: (id) => { const o = S.objets[id], c = coutPlus(o); if (o.plus < plusMax() && peutPayer(c)) { payer(c); o.plus++; } return 2; },
  retremper: (id, st) => { retremper(S.objets[id], st); return 2; },
  mettre: (h, id) => { if (porteur(+id) < 0 && peutPorter(+h, S.objets[id])) S.heros[h].gear[S.objets[id].slot] = +id; return 2; },
  retirer: (h, s) => { delete S.heros[h].gear[s]; return 2; },
};
/* Double clic : ces gestes dépensent ou détruisent, et la liste bouge sous le doigt. Le second clic ne compte pas.
   Vendre des matériaux peut se répéter, mais pas glisser sur la ligne voisine. */
const UNE_FOIS = ['am', 'recruter', 'fondre', 'vendreobj', 'racheter', 'sublimer', 'eveiller', 'retremper', 'plus'], DOUBLE = 500;
let dernier = { a: '', t: -DOUBLE };
function enTrop(a, t) {
  const quoi = a.split(':')[0], unique = UNE_FOIS.includes(quoi); if (!unique && quoi !== 'vendre') return false;
  if (t - dernier.t < DOUBLE && (unique || a !== dernier.a)) return true;
  dernier = { a, t }; return false;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled || !b.dataset.a || enTrop(b.dataset.a, e.timeStamp)) return;
  const [a, ...args] = b.dataset.a.split(':'), r = ACTIONS[a](...args); if (r !== 3) message = ''; if (r === 1) return;
  afficher(); if (r === 2 && fenetre) { const y = dlg.scrollTop; fenetreObjet(...fenetre); dlg.scrollTop = y; const n = dlg.querySelector(`[data-a="${b.dataset.a}"]`); if (n) n.focus({ preventScroll: true }); }
});
document.addEventListener('change', (e) => { if (e.target.id === 'pour') { S.sel = +e.target.value; S.selM = 0; message = ''; e.target.blur(); afficher(); } if (e.target.id === 'set') { choix.set = +e.target.value; if (!SETS[choix.set].slots.includes(choix.slot)) choix.slot = SETS[choix.set].slots[0]; e.target.blur(); afficher(); } });

/* ---------- Démarrage ---------- */
S = charger() || nouvellePartie();
{ const parti = Date.now() - S.t, R = avancer(Date.now()), premier = !S.intro; S.intro = 1; if (repare) noter(`Ta partie était abîmée : elle a été réparée${copie ? ', et une copie est gardée' : ''}.`); afficher(); if (gele === 'illisible') illisible(); else if (gele) { /* déjà en pause */ } else if (premier) intro(); else if (parti > MIN) rapport(R, parti); }
/* Ne pas redessiner sous une liste déroulante ouverte. */
const choixOuvert = () => !!document.activeElement && document.activeElement.tagName === 'SELECT';
document.addEventListener('toggle', (e) => { if (e.target.id === 'butin') butinOuvert = e.target.open; }, true);
let tics = 0, afficherPlusTard = false;
setInterval(() => {
  if (gele) return;
  const avant = S.t, R = avancer(Date.now()), absent = Date.now() - avant;
  if (R.change && !choixOuvert()) afficher(); else { if (R.change) afficherPlusTard = true; else if (afficherPlusTard && !choixOuvert()) { afficherPlusTard = false; afficher(); } vivant(); if (++tics % 30 === 0) sauver(); }
  if (absent > 5 * MIN && !dlg.open) rapport(R, absent);
}, 150);
addEventListener('pagehide', sauver);
addEventListener('storage', (e) => { if (e.key === CLE && e.newValue !== null && e.newValue !== vu && !gele) pause(); });
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
/* Une fenêtre qui protège la partie ne se ferme pas avec Échap. */
dlg.addEventListener('cancel', (e) => { if (gele) e.preventDefault(); });
dlg.addEventListener('close', () => { if (gele) dlg.showModal(); });
