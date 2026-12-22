/* Affichage, clics et boucle de temps. Les règles sont dans core.js. */
const $ = (i) => document.getElementById(i), dlg = $('dlg');
const CLE = 'forge-guilde-v2';
const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) { /* stockage indisponible */ } };
const charger = () => { try { const s = JSON.parse(localStorage.getItem(CLE)); return s && (s.v === 2 || s.v === 3) ? migrer(s) : null; } catch (e) { return null; } };
const nb = (n) => Math.round(n).toLocaleString('fr-FR');
const pct = (x) => Math.round(x * 100) + ' %';
const pl = (n, m) => `${nb(n)} ${m}${n > 1 ? 's' : ''}`;
const min1 = (t) => t.replace(/^L/, 'l');
const de = (n) => (/^[OÉ]/.test(n) ? "d'" : 'de ') + n;
function duree(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)); if (s < 60) return s + ' s';
  const m = Math.floor(s / 60); if (m < 60) return m + ' min' + (s % 60 ? ' ' + String(s % 60).padStart(2, '0') : '');
  return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
}
const coutTxt = (c) => Object.entries(c).map(([k, v]) => `${nb(v)} ${nomRes(k)}`).join(', ');
const coutDetail = (c) => Object.entries(c).map(([k, v]) => `<span class="${stock(k) >= v ? 'ok' : 'no'}">${nb(v)} ${nomRes(k)}</span> (tu as ${nb(stock(k))})`).join(', ');
const bt = (a, t, o = {}) => `<button data-a="${a}" ${o.id ? `id="${o.id}"` : ''} class="${o.c || ''}" ${o.on === undefined ? '' : `aria-pressed="${!!o.on}"`} ${o.off ? 'disabled' : ''}>${t}</button>`;
const stTxt = (st, v) => `<span style="color:${STATS[st].c}">${nb(v)}${STATS[st].u || ''} ${STATS[st].n.toLowerCase()}</span>`;

let onglet = 'forge', choix = { set: 0, slot: 'arme', type: 'marteau' }, fiche = 0, lot = 1, filtre = 'tout';
const ONGLETS = { forge: 'Forge', stock: 'Stock', boutique: 'Boutique', donjons: 'Donjons', heros: 'Aventuriers', codex: 'Codex', guilde: 'Guilde' };

/* ---------- Sprites utiles ---------- */
const icone = (slot, set, t = 2.5, type = 'epee') => { const [c, d] = SETS[set].col; if (slot === 'arme' && type !== 'epee') return img(sprite(ARMES[type], { c, d }), t * 1.35); return img(sprite(OBJETS[slot], slot === 'anneau' ? { y: c, Y: d } : { c, d }), t); };
const portrait = (h) => heros(HEROS[h], Object.fromEntries(Object.entries(S.heros[h].gear).map(([s, id]) => [s, SETS[S.objets[id].set].col])));

/* ---------- Écrans ---------- */
function rangAmelio(k) {
  const u = AMELIOS[k], l = am(k), c = l < u.max && u.cout(l);
  return `<div class="up li"><div><h3>${u.n}, niveau ${l + 1}</h3><p>${u.fx(l)}</p>${c ? `<p class="ok">Ensuite : ${u.fx(l + 1)}</p>` : ''}</div>${c ? bt('am:' + k, `Améliorer<small>${coutTxt(c)}</small>`, { off: !peutPayer(c) }) : '<b>Maximum</b>'}</div>`;
}
const lignesObjet = (o) => `<div class="ln">${Object.entries(statsObjet(o)).map(([s, v]) => stTxt(s, v)).join('')}</div>`;
const qualite = (o) => `<b style="color:${QUALITES[o.q].c}">${QUALITES[o.q].n}</b>`;
const pct1 = (x) => (x * 100).toLocaleString('fr-FR', { maximumFractionDigits: x < 0.1 ? 1 : 0 }) + ' %';
const tableQualite = (set) => `<div><h3>Chances de qualité, maîtrise ${maitrise(set)}</h3>${chancesQualite(maitrise(set)).map((c, i) => `<div class="qual"><span style="color:${QUALITES[i].c}">${maj(QUALITES[i].n)}</span><div class="bar"><i style="width:${c * 100}%;background:${QUALITES[i].c}"></i></div><b>${pct1(c)}</b></div>`).join('')}</div>`;
const porteursDe = (type) => { const l = S.heros.map((_, h) => HEROS[h]).filter((x) => x.arme === type).map((x) => x.n); return l.length ? 'pour ' + l.join(', ') : 'personne pour l\'instant'; };
const connus = (set) => Object.keys(SLOTS).filter((s) => S.plans[set + '-' + s]).length;
const ECRANS = {
  forge() {
    const f = S.file[0], { set, slot } = choix, a = S.plans[set + '-' + slot], cout = coutForge(set, slot), m = SETS[set].metal;
    const pourquoi = !a ? `Ce plan tombe sur ${DONJONS[set - 1].boss}, dans ${min1(DONJONS[set - 1].n)}.` : !forgeable(set, slot) ? `Améliore le foyer pour travailler : ${m}.` : S.file.length >= FILE_MAX ? "La file d'attente est pleine." : '';
    return `<div class="two"><section class="box"><h2>Sur l'enclume</h2>${f ? `<div class="face">${icone(f.slot, f.set, 3, f.type)}<p><b>${nomObjet({ ...f, plus: 0 })}</b><br>Reste <span id="freste"></span></p></div><div class="bar"><i id="fbar"></i></div>` : "<p>L'enclume est libre. Choisis un plan à forger.</p>"}
      ${S.file.length > 1 ? `<p><b>Ensuite :</b> ${S.file.slice(1).map((x) => nomObjet({ ...x, plus: 0 })).join(', ')}</p>` : ''}</section>
    <section class="box"><h2>Plans de forge</h2><label class="row"><b>Panoplie</b><select id="set" class="x">${SETS.map((s, i) => (i <= S.ouvert ? `<option value="${i}" ${i === set ? 'selected' : ''}>Panoplie ${s.n} (${connus(i)} sur 5)</option>` : '')).join('')}</select></label>
      <div class="g5">${Object.entries(SLOTS).map(([k, s]) => bt('slot:' + k, `${icone(k, set, 2.5, k === 'arme' ? choix.type : undefined)}${s.n}<small>${S.plans[set + '-' + k] ? 'connu' : 'à trouver'}</small>`, { on: k === slot })).join('')}</div>
      ${slot === 'arme' ? `<div class="g3">${Object.entries(ARMES_TYPES).filter(([, y]) => y.forge).map(([k, y]) => bt('type:' + k, `${y.n}<small>${porteursDe(k)}</small>`, { on: k === choix.type })).join('')}</div><p class="soft">La forge ne fait pas les arcs : ils s'achètent à la boutique.</p>` : ''}
      <h3>${nomPiece(slot, choix.type)} ${SETS[set].n}</h3>
      <div class="ln">${lignes(set, slot).map((st) => { const o = { set, slot, plus: 0 }; return `<span style="color:${STATS[st].c}">${nb(valeurLigne(o, st, 0))} à ${nb(valeurLigne(o, st, 1))}${STATS[st].u || ''} ${STATS[st].n.toLowerCase()}</span>`; }).join('')}</div>
      <p class="soft">Bonus par pièce portée en plus de la première : ${Object.entries(SETS[set].s).map(([s, v]) => `+${(v * BONUS_SET).toLocaleString('fr-FR')}${STATS[s].u || ''} ${STATS[s].n.toLowerCase()}`).join(', ')}.</p>
      ${tableQualite(set)}
      <p>Coût : ${coutDetail(cout)}</p>${pourquoi ? `<p class="no">${pourquoi}</p>` : ''}
      ${bt('forger', `Forger<small>${duree(tempsForge(set, slot))}</small>`, { c: 'go', off: pourquoi || !peutPayer(cout) })}</section>
    <section class="box"><h2>Améliorer la forge</h2>${Object.keys(AMELIOS).filter((k) => AMELIOS[k].g === 'forge').map(rangAmelio).join('')}<p class="li">Renforcement des pièces : jusqu'à <b class="or">+${plusMax()}</b>. Les boss gardent d'autres plans d'amélioration.</p></section></div>`;
  },
  stock() {
    const L = Object.values(S.objets).filter((o) => filtre === 'tout' || o.slot === filtre).map((o) => ({ o, h: porteur(o.id) })).sort((a, b) => (a.h >= 0) - (b.h >= 0) || b.o.set - a.o.set || jetMoyen(b.o) - jetMoyen(a.o));
    const nLibres = libres().length, r = S.rachat;
    return `<div class="two"><section class="box"><h2>Matériaux</h2>${choixLot(['1', '10', '100', 'tout'], 'Vendre par')}
      ${Object.keys(PRIX).filter((k) => enVente(k) || stock(k)).map((k) => { const n = lot === 'tout' ? stock(k) : Math.min(lot, stock(k)); return `<div class="li mat">${pastille(k)}<div><b>${maj(nomRes(k))}</b><small class="soft">${nb(prixVente(k))} or l'unité</small></div><b class="qte">${nb(stock(k))}</b>${bt('vendre:' + k, n ? `Vendre ${nb(n)}<small>+${nb(n * prixVente(k))} or</small>` : 'Vendre', { off: !n })}</div>`; }).join('')}
      <div class="li mat">${pastille('essence')}<div><b>Essence</b><small class="soft">Sert à retremper, vient des pièces fondues</small></div><b class="qte">${nb(S.essence)}</b></div></section>
    <section class="box"><h2>Équipements</h2><p>${pl(nLibres, 'pièce')} disponible${nLibres > 1 ? 's' : ''}, ${Object.keys(S.objets).length - nLibres} portée${Object.keys(S.objets).length - nLibres > 1 ? 's' : ''}</p>
      <div class="g3">${[['tout', 'Tout'], ...Object.entries(SLOTS).map(([k, v]) => [k, v.n])].map(([k, n]) => bt('filtre:' + k, n, { on: filtre === k })).join('')}</div>
      ${r ? `<div class="row li"><p class="x">Dernière vente : ${nomObjet(r.o)}</p>${bt('racheter', `Annuler la vente<small>${nb(r.prix)} or</small>`, { off: S.or < r.prix })}</div>` : ''}
      ${L.map(({ o, h }) => `<div class="li obj">${icone(o.slot, o.set, 2.5, o.type)}<div><b>${nomObjet(o)}</b>${lignesObjet(o)}<small>Qualité ${qualite(o)}${h >= 0 ? `, porté par ${HEROS[h].n}` : ''}</small></div>${h >= 0 ? bt(`gear:${h}:${o.slot}`, 'Voir') : `<div class="duo">${bt('vendreobj:' + o.id, `Vendre<small>+${nb(prixObjet(o))} or</small>`)}${bt('fondre:' + o.id, `Fondre<small>${coutTxt(Object.fromEntries(Object.entries(gainFonte(o)).filter(([, v]) => v)))}</small>`)}</div>`}</div>`).join('') || '<p>Rien ici. Forge une pièce pour commencer.</p>'}</section></div>`;
  },
  boutique() {
    const arcs = SETS.map((_, i) => i).filter(arcDebloque).reverse();
    return `<section class="box"><div class="face">${img(heros(MARCHAND), 5)}<div><h2>La boutique</h2><p>« Tout est là, sans risquer ta guilde. Forcément, ça se paie. »</p><p>Tu as <b class="or">${nb(S.or)} or</b></p></div></div></section>
    <div class="two"><section class="box"><h2>Arcs</h2><p class="soft">Impossibles à forger. Bats un boss pour que le marchand propose l'arc de sa panoplie. Nouvel arrivage dans <span data-arrivage></span>.</p>
      ${arcs.map((set) => { const j = S.boutique.arcs[set], o = { set, slot: 'arme', type: 'arc', plus: 0, ...j }; return `<div class="li obj">${icone('arme', set, 2.5, 'arc')}<div><b>Arc ${SETS[set].n}</b>${j ? `${lignesObjet(o)}<small>Qualité ${qualite(o)}</small>` : '<br><span class="soft">Vendu, attends le prochain arrivage</span>'}</div>${j ? bt('arc:' + set, `Acheter<small>${nb(PRIX_ARC[set])} or</small>`, { off: S.or < PRIX_ARC[set], c: 'go' }) : ''}</div>`; }).join('')}</section>
    <section class="box"><h2>Matériaux</h2>${choixLot(['1', '10', '100'], 'Acheter par')}<p class="soft">D'autres matériaux arrivent quand tu découvres de nouveaux donjons.</p>
      ${Object.keys(PRIX).filter(enVente).map((k) => { const n = lotAchat(k); return `<div class="li mat">${pastille(k)}<div><b>${maj(nomRes(k))}</b><small class="soft">${nb(PRIX[k])} or l'unité</small></div><span class="qte soft">stock ${nb(stock(k))}</span>${bt('acheter:' + k, `Acheter ${n}<small>${nb(n * PRIX[k])} or</small>`, { off: S.or < n * PRIX[k] })}</div>`; }).join('')}</section></div>`;
  },
  donjons() {
    const d = S.sel, D = DONJONS[d]; S.equipe = S.equipe.filter((h) => !enRoute(h)); S.selM = Math.min(S.selM, S.menace[d]);
    const m = S.selM, f = force(S.equipe, d, m), plein = S.exp.length >= expMax(), manque = plansManquants(d);
    const pourquoi = plein ? (am('cartes') ? 'Tes deux expéditions sont en cours.' : "Une expédition est déjà en cours. Améliore la salle des cartes, dans l'onglet Guilde, pour en lancer deux en même temps.") : !S.equipe.length ? 'Choisis au moins un aventurier.' : '';
    const sv = seuilsDe(d, m), k = (1 + 0.6 * m) * (1 + bonusCodex(d, 'butin'));
    return `${S.exp.length ? `<section class="box"><h2>En cours</h2>${S.exp.map((e, i) => `<div class="li"><div class="row"><p class="x"><b>${DONJONS[e.d].n}</b>${e.m ? `, menace ${e.m}` : ''}, retour dans <span data-reste="${i}"></span><br>${pct(e.chance)} de réussite</p>${bt('boucle:' + i, `Enchaîner : ${e.boucle ? 'oui' : 'non'}`, { on: e.boucle })}</div><canvas class="run" data-run="${i}" width="180" height="50" style="margin-top:10px" role="img" aria-label="L'équipe avance dans le donjon"></canvas></div>`).join('')}</section>` : ''}
    <div class="two"><section class="box"><h2>Donjons</h2>${DONJONS.map((x, i) => i < S.ouvert ? bt('dj:' + i, `${img(sprite(MONSTRES[x.mob]), 2.5)}<span>${x.n}<small>Niveau conseillé ${x.niv}, ${duree(x.dur)}, ${pl(S.victoires[i] || 0, 'victoire')}</small></span>`, { c: 'dj', on: i === d }) : i === S.ouvert ? bt('', `???<small>Bats ${DONJONS[i - 1].boss} pour le trouver</small>`, { off: 1 }) : '').join('')}</section>
    <section class="box"><div class="face">${img(sprite(MONSTRES[D.mob]), 4)}<div><h2>${D.n}</h2><p>${infosMonstre(d)}</p></div></div>
      ${S.menace[d] ? `<div><h3>Menace</h3><p class="soft">Plus dur, mais plus de butin et d'expérience.</p><div class="g5" style="margin-top:6px">${Array.from({ length: S.menace[d] + 1 }, (_, i) => bt('menace:' + i, i || 'Normal', { on: i === m })).join('')}</div></div>` : ''}
      <div><h3>Équipe (${EQUIPE_MAX} au maximum)</h3><div class="g3" style="margin-top:6px">${S.heros.map((x, h) => bt('eq:' + h, `${img(portrait(h), 2.5)}${HEROS[h].n}<small>${enRoute(h) ? 'en donjon' : 'niveau ' + x.niv}</small>`, { on: S.equipe.includes(h), off: enRoute(h) })).join('')}</div></div>
      ${Object.keys(sv).length ? `<div><h3>Indispensable, en moyenne dans l'équipe</h3>${Object.entries(sv).map(([s, v]) => { const x = f.seuils.find((y) => y.s === s); return `<p>${STATS[s].n} : ${x ? `<b class="${x.ok ? 'ok' : 'no'}">${x.a}</b> sur ` : ''}${v}${STATS[s].u || ''}${x && !x.ok ? ' <span class="no">(insuffisant)</span>' : ''}</p>`; }).join('')}</div>` : ''}
      ${S.equipe.length ? `<div>${f.detail.map((x) => `<p>${HEROS[x.h].n} : ${nb(x.mob.v)} dégâts${palier(d, 'faible') ? ' ' + stEl(x.mob.e) : ''}${!palier(d, 'boss') || x.mob.e === x.boss.e && Math.round(x.mob.v) === Math.round(x.boss.v) ? '' : `, ${nb(x.boss.v)} ${stEl(x.boss.e)} contre le boss`}. Encaisse ${nb(x.pv)}</p>`).join('')}</div>
      <p>Force <b class="or">${nb(f.r * 100)}</b> (105 pour réussir à coup sûr)<br>Réussite <b class="or">${pct(f.chance)}</b>, durée <b class="or">${duree(f.dur)}</b></p>` : ''}
      <p>Butin : ${nb(D.or * k * (1 + 0.1 * am('comptoir')))} or, ${coutTxt(Object.fromEntries(Object.entries(D.metal).map(([a, v]) => [a, v * k])))}, ${nb(D.mat * k)} ${MATS[d]}, et ${D.tues} monstres pour le codex</p>
      <p>${maj(D.boss)} : ${manque.length ? `il reste ${pl(manque.length, 'plan')} de la panoplie ${SETS[d + 1].n} (${pct(chancePlan(d, f.butin))} de chance par victoire)` : `panoplie ${SETS[d + 1].n} complète`}${S.plansPlus[d] ? '' : ", et un plan d'amélioration"}.</p>
      ${pourquoi ? `<p class="no">${pourquoi}</p>` : ''}<div class="row">${bt('partir:1', 'Envoyer et enchaîner', { c: 'go x', off: pourquoi })}${bt('partir:0', 'Envoyer une fois', { c: 'x', off: pourquoi })}</div></section></div>`;
  },
  heros() {
    const h = fiche, H = S.heros[h], D = HEROS[h], st = statsHeros(h), gear = Object.fromEntries(Object.entries(H.gear).map(([s, id]) => [s, S.objets[id]])), bs = bonusSet(gear), c = coutReset(h), dep = Object.values(H.alloc).some((v) => v);
    return `<div class="g3">${S.heros.map((x, i) => bt('fiche:' + i, `${img(portrait(i), 2.5)}${HEROS[i].n}<small>niveau ${x.niv}${x.pts ? `, ${pl(x.pts, 'point')}` : ''}</small>`, { on: i === h })).join('')}</div>
    <div class="two"><section class="box"><div class="face">${img(portrait(h), 5)}<div><h2>${D.n}</h2><p>${maj(D.job)}, niveau ${H.niv}${enRoute(h) ? ', en donjon' : ''}<br>Ne porte que ${ARMES_TYPES[D.arme].pluriel}. Classe : ${CLASSES[D.classe].passif}<br>Élément favori : ${stEl(D.el)} (+25 % de dégâts)</p></div></div>
      <div><p>Expérience ${nb(H.xp)} sur ${nb(xpPour(H.niv))}</p><div class="bar"><i style="width:${H.xp / xpPour(H.niv) * 100}%"></i></div></div>
      <div class="st">${Object.entries(STATS).map(([k, s]) => `<div><span style="color:${s.c}">${s.n}</span><b>${nb(st[k])}${s.u || ''}</b></div>`).join('')}</div>
      <h3>Points à répartir : <span class="or">${H.pts}</span></h3><div class="pt">${Object.entries(POINT).map(([k, v]) => bt('pt:' + k, `${STATS[k].n}<small>+${v.toLocaleString('fr-FR')} par point (${H.alloc[k] || 0})</small>`, { off: !H.pts })).join('')}</div>
      <div class="row">${bt('pas', `Placer par ${pas}`, {})}${bt('redis', `Tout redistribuer<small>${coutTxt(c)}</small>`, { off: !dep || !peutPayer(c) })}</div></section>
    <section class="box"><h2>Équipement</h2><p class="soft">Un changement fait pendant une expédition compte au prochain départ.</p>${Object.keys(SLOTS).map((s) => { const o = gear[s]; return `<div class="li obj">${o ? icone(s, o.set, 2.5, o.type) : img(sprite(s === 'arme' && D.arme !== 'epee' ? ARMES[D.arme] : OBJETS[s], { c: '#3f7376', d: '#2f5f62', w: '#3f7376', y: '#3f7376', Y: '#2f5f62', i: '#3f7376', b: '#2f5f62', f: '#2f5f62' }), s === 'arme' && D.arme !== 'epee' ? 3.4 : 2.5)}<div>${o ? `<b>${nomObjet(o)}</b>${lignesObjet(o)}` : `<b>${nomPiece(s, D.arme)}</b><br><span class="soft">Rien d'équipé</span>`}</div>${bt(`gear:${h}:${s}`, 'Changer')}</div>`; }).join('')}
      ${Object.entries(bs.n).filter(([, n]) => n > 1).map(([set, n]) => `<p class="li"><b>Panoplie ${SETS[set].n}, ${n} pièces :</b> ${Object.entries(SETS[set].s).map(([s, v]) => stTxt(s, v * BONUS_SET * (n - 1))).join(', ')}</p>`).join('')}</section></div>`;
  },
  codex() {
    return `<p>Plus tes aventuriers tuent un monstre, mieux la guilde le connaît. Un échec compte aussi, mais pour moins.</p><div class="two">${DONJONS.map((D, d) => {
      if (d >= S.ouvert) return `<section class="box"><div class="face">${img(sprite(MONSTRES[D.mob], OMBRE), 4)}<div><h2>???</h2><p class="soft">Monstre jamais rencontré</p></div></div></section>`;
      const n = S.codex[d], suite = PALIERS.find((p) => n < p.n && !(p.id && palier(d, p.id))), sv = Object.entries(D.seuils);
      return `<section class="box"><div class="face">${img(sprite(MONSTRES[D.mob]), 4)}<div><h2>${D.nom}</h2><p><b class="or">${nb(n)}</b> tués</p></div></div>
        ${suite ? `<div><p>Prochain palier : ${nb(suite.n)}</p><div class="bar"><i style="width:${n / suite.n * 100}%"></i></div></div>` : '<p class="ok">Tout est connu sur ce monstre.</p>'}
        <p>${infosMonstre(d)}</p>
        <div>${PALIERS.map((p) => { const ok = p.id ? palier(d, p.id) : n >= p.n; return `<div class="pal ${ok ? 'ok' : 'soft'}"><span>${p.t}</span><span>${ok ? 'acquis' : nb(p.n)}</span></div>`; }).join('')}</div>
        <div class="li"><h3>${D.n}</h3><p>Durée ${duree(D.dur)}, niveau conseillé ${D.niv}, ${D.tues} monstres par victoire<br>${sv.length ? 'Indispensable : ' + sv.map(([s, v]) => stTxt(s, v)).join(', ') : 'Aucune statistique indispensable'}<br>Plans : panoplie ${SETS[d + 1].n} (${connus(d + 1)} sur 5)</p></div></section>`;
    }).join('')}</div>`;
  },
  guilde() {
    const n = S.heros.length;
    return `<div class="two"><section class="box"><h2>Améliorer la guilde</h2>${Object.keys(AMELIOS).filter((k) => AMELIOS[k].g === 'guilde').map(rangAmelio).join('')}</section>
    <div class="box"><h2>Réserves</h2><div class="st">${MATS.map((m, i) => (i < S.ouvert ? `<div><span>${m}</span><b>${nb(S.mats[i])}</b></div>` : '')).join('')}</div>
    ${n < HEROS.length ? `<h2>Prochaine recrue</h2><div class="face">${img(heros(HEROS[n]), 4)}<p><b>${HEROS[n].n}</b>, ${HEROS[n].job}<br>Porte ${ARMES_TYPES[HEROS[n].arme].pluriel}<br>Élément favori : ${stEl(HEROS[n].el)}<br>Arrive en améliorant le dortoir.</p></div>` : ''}</div></div>`;
  },
};
const inconnu = (n) => `<span class="soft">inconnu (${nb(n)} à tuer)</span>`;
const infosMonstre = (d) => {
  const D = DONJONS[d], f = palier(d, 'faible'), b = palier(d, 'boss'), reste = (id) => PALIERS.find((p) => p.id === id).n - S.codex[d];
  return `Les monstres craignent : ${f ? stEl(D.faible) : inconnu(reste('faible'))}<br>${maj(D.boss)} craint : ${b ? stEl(D.faibleBoss) : inconnu(reste('boss'))}<br>Tous résistent : ${b ? (D.resiste ? stEl(D.resiste) : 'à rien') : inconnu(reste('boss'))}<br>Attaque reçue : ${stEl(D.att)}`;
};
const OMBRE = Object.fromEntries(Object.keys(PAL).map((k) => [k, '#0c2a2e']));
const MARCHAND = { cheveux: '#8b8f9c', habit: ['#7b4a8c', '#4f2d63'], barbe: 1, sansArme: 1 };
const COULEURS = { fer: '#b7bcc8', acier: '#dcecf2', mithril: '#7ff0c0', adamant: '#d58cff', essence: '#ffd95a', mat0: '#f0a3a0', mat1: '#fdf6e3', mat2: '#a8e6ea', mat3: '#7b4a8c', mat4: '#7fd6e8', mat5: '#a08070', mat6: '#ff7b2e', mat7: '#3e9c74' };
/* Lingot pour les métaux, gemme ronde pour le reste */
const LINGOT = ['...oooooooo.', '..occcccccwo', '.occccccccdo', 'occcccccccdo', 'oddddddddddo', 'oddddddddddo', '.oooooooooo.'], GOUTTE = ['...oooo...', '..occcco..', '.occwccdo.', 'occwcccddo', 'occccccddo', 'occcccdddo', '.occcdddo.', '..oddddo..', '...oooo...'];
const pastille = (k) => { const c = COULEURS[k]; return img(sprite(METAUX[k] ? LINGOT : GOUTTE, { c, d: assombrir(c) }), 3); };
const assombrir = (c) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.68).toString(16).padStart(2, '0')).join('');
const lotAchat = () => (lot === 'tout' ? 100 : lot);
const choixLot = (l, t) => `<div class="row"><b>${t}</b>${l.map((n) => bt('lot:' + n, n, { on: String(l.includes('tout') ? lot : lotAchat()) === n })).join('')}</div>`;
const stEl = (e) => `<b style="color:${STATS[e].c}">${e === 'agilite' ? 'air (agilité)' : STATS[e].n.toLowerCase()}</b>`;
let pas = 1;

function conseil() {
  if (S.heros.some((h, i) => HEROS[i].arme === 'arc' && !h.gear.arme) && S.or >= PRIX_ARC[0]) return 'Éloi est archer et n\'a pas d\'arc : achètes-en un à la boutique.';
  if (S.heros.some((h) => h.pts)) return 'Des points de caractéristiques attendent dans Aventuriers.';
  if (!S.exp.length) return !Object.keys(S.objets).length && !S.file.length ? "Commence ici : forge un marteau de l'apprenti pour Brune, les rats craignent le feu." : "Personne n'est en donjon. Envoie une équipe depuis l'onglet Donjons.";
  if (!S.file.length && S.heros.some((h) => Object.keys(SLOTS).some((s) => !h.gear[s] && forgeable(0, s))) && S.metal.fer >= 8) return "L'enclume est libre et il manque des pièces à tes aventuriers.";
  if (Object.keys(AMELIOS).some((k) => am(k) < AMELIOS[k].max && peutPayer(AMELIOS[k].cout(am(k))))) return 'Tu peux payer une amélioration de la forge ou de la guilde.';
  return S.victoires[7] ? 'Cendregueule est vaincu ! Reste à dompter les menaces.' : `Objectif : vaincre ${DONJONS[S.ouvert - 1].boss}, dans ${min1(DONJONS[S.ouvert - 1].n)}.`;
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
  S.heros.forEach((_, h) => { if (!enRoute(h)) x.drawImage(portrait(h), 90 + h * 20, 40 + (h % 2) * 4 - (!calme.matches && Math.floor(t / 420 + h * 1.7) % 4 === 0 ? 1 : 0)); });
}
const DECOR = [['#4d4a35', '#625e45'], ['#3a4560', '#4c5a7a'], ['#2f5a63', '#437a82'], ['#4b2f56', '#63406f'], ['#2c4a5c', '#3e6478'], ['#5a4238', '#76584a'], ['#6b2a20', '#8f3c28'], ['#5a1f2c', '#7d2f36']];
function dessinerRun(cv, e, t) {
  const x = cv.getContext('2d'), p = Math.min(0.999, (t - e.debut) / (e.fin - e.debut)), D = DONJONS[e.d], [a, b] = DECOR[e.d], L = 180, HT = 50;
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
    x.drawImage(M, mx, my, M.width * z, M.height * z); if (boss) x.drawImage(sprite(COURONNE), mx + (e.d === 7 ? 6 : e.d === 2 || e.d === 0 || e.d === 6 ? 3 : 12), Math.max(0, my - 3));
  }
  if (!marche) { const v = 1 - (u - 0.25) / 0.75; rect(x, '#1c1420', 108, 2, 52, 4); rect(x, '#ff7b6a', 109, 3, Math.max(0, 50 * v), 2); }
  for (let i = 0; i < 5; i++) rect(x, i < salle ? '#9df0b8' : i === salle ? '#ffd95a' : '#1c1420', 6 + i * 6, 3, 4, 3);
}
/* Seulement ce qui bouge, pour ne pas gêner les clics. */
function vivant() {
  const t = Date.now(), f = S.file[0]; dessinerForge(t);
  if (f && $('fbar')) { $('fbar').style.width = f.fait / f.besoin * 100 + '%'; $('freste').textContent = duree(f.besoin - f.fait); }
  document.querySelectorAll('[data-reste]').forEach((e) => { const x = S.exp[e.dataset.reste]; if (x) e.textContent = duree(x.fin - t); });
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
  ouvrir(`<h2>${nomPiece(slot, HEROS[h].arme)} ${de(HEROS[h].n)}</h2>${o ? `<div class="box"><div class="face">${icone(slot, o.set, 3, o.type)}<p><b>${nomObjet(o)}</b><br>Qualité ${qualite(o)}</p></div>
    ${Object.keys(o.jets).map((st) => `<div class="row"><span class="x">${stTxt(st, valeurLigne(o, st))} <small class="soft" style="display:inline">(de ${nb(valeurLigne(o, st, QUALITES[o.q].jets[0]))} à ${nb(valeurLigne(o, st, QUALITES[o.q].jets[1]))})</small></span>${bt(`retremper:${o.id}:${st}`, `Retremper<small>${coutTxt(cr)}</small>`, { off: !peutPayer(cr) })}</div>`).join('')}
    <p class="soft">Retremper relance une ligne au hasard, dans la fourchette de sa qualité : en mieux ou en pire. L'essence vient des pièces fondues.</p>
    <div class="row">${c ? bt('plus:' + o.id, `Renforcer à +${o.plus + 1}<small>${coutTxt(c)}</small>`, { c: 'go x', off: !peutPayer(c) }) : `<p class="x">Renforcée au maximum. Il faut un nouveau plan d'amélioration.</p>`}${bt('retirer:' + h + ':' + slot, 'Retirer')}</div></div>` : "<p>Rien d'équipé.</p>"}
    <h3>Au stock, pour ${min1(DONJONS[d].n)}</h3>${libres(slot).filter((x) => peutPorter(h, x)).map((x) => ({ x, e: effet(x) })).sort((a, b) => b.e.v - a.e.v).map(({ x, e }) => `<div class="li obj">${icone(slot, x.set, 2.5, x.type)}<div><b>${nomObjet(x)}</b>${lignesObjet(x)}${e.t}</div>${bt(`mettre:${h}:${x.id}`, 'Équiper')}</div>`).join('') || `<p>Aucune autre pièce libre${slot === 'arme' ? ` parmi ${ARMES_TYPES[HEROS[h].arme].pluriel.replace('des', 'les')}` : ''}.</p>`}${slot === 'arme' && !ARMES_TYPES[HEROS[h].arme].forge ? bt('aller:boutique', 'Voir les arcs à la boutique') : ''}${bt('fermer', 'Fermer')}`);
  fenetre = [h, slot];
}
let fenetre = null;
function rapport(R, ms) {
  if (!R.nb && !R.faits.length) return;
  ouvrir(`<h2>Pendant ton absence</h2><p>${duree(ms)} ont passé.</p>${R.nb ? `<p>${pl(R.nb, 'expédition')}, dont ${R.victoires} réussie${R.victoires > 1 ? 's' : ''}.</p><p>Butin : <b class="or">${coutTxt(R.gains) || 'rien'}</b></p>` : ''}${R.plans.length ? `<p class="ok">Plans trouvés : ${R.plans.join(', ')}.</p>` : ''}${R.faits.length ? `<p>Pièces terminées : ${R.faits.join(', ')}.</p>` : ''}${bt('fermer', 'Reprendre le marteau', { c: 'go' })}`);
}
const intro = () => ouvrir(`<h2>Bienvenue à la guilde</h2><div class="row">${img(sprite(FORGERON), 4)}${img(heros(HEROS[0]), 4)}${img(heros(HEROS[1]), 4)}</div><p>Tu es le nouveau forgeron. Brune et Éloi descendent dans les donjons avec ce que tu leur forges.</p><p><b>Lis le donjon.</b> Les monstres et leur boss craignent chacun un élément, attaquent avec un autre, et exigent parfois une statistique précise.</p><p><b>Remplis le codex.</b> Tuer des monstres révèle leurs faiblesses, puis donne des bonus contre eux.</p><p><b>Trouve les plans.</b> Les boss laissent tomber les plans des panoplies. Meilleure est ta forge, meilleures sont tes chances de sortir une belle qualité.</p><p><b>Respecte les classes.</b> Chaque aventurier ne porte que l'arme de sa classe. Éloi est archer : son arc s'achète à la boutique.</p><p><b>Laisse tourner.</b> Les expéditions et la forge continuent quand la page est fermée.</p>${bt('fermer', 'Allumer la forge', { c: 'go' })}`);

/* ---------- Clics ---------- */
const ACTIONS = {
  onglet: (k) => { onglet = k; }, slot: (k) => { choix.slot = k; }, type: (k) => { choix.type = k; }, forger: () => { lancerForge(choix.set, choix.slot, choix.type); },
  am: (k) => { const c = AMELIOS[k].cout(am(k)); if (!peutPayer(c)) return; payer(c); S.am[k] = am(k) + 1; noter(`${AMELIOS[k].n} : niveau ${am(k) + 1}.`); if (k === 'dortoir') { S.heros.push(nouveauHeros()); noter(`${HEROS[S.heros.length - 1].n} rejoint la guilde.`); } },
  fondre: (id) => { const o = S.objets[id]; if (!o || porteur(+id) >= 0) return; Object.entries(gainFonte(o)).forEach(([k, v]) => ajouter(k, v)); delete S.objets[id]; },
  dj: (d) => { S.sel = +d; S.selM = 0; }, menace: (m) => { S.selM = +m; },
  eq: (h) => { h = +h; S.equipe = S.equipe.includes(h) ? S.equipe.filter((x) => x !== h) : [...S.equipe, h].slice(-EQUIPE_MAX); },
  partir: (b) => { if (S.exp.length < expMax() && S.equipe.length) partir(S.sel, S.selM, [...S.equipe], b === '1', Date.now()); },
  boucle: (i) => { S.exp[i].boucle = !S.exp[i].boucle; }, fiche: (h) => { fiche = +h; },
  pas: () => { pas = pas === 1 ? 5 : pas === 5 ? 25 : 1; },
  pt: (k) => { const H = S.heros[fiche], n = Math.min(pas, H.pts); H.pts -= n; H.alloc[k] = (H.alloc[k] || 0) + n; },
  redis: () => { const c = coutReset(fiche), H = S.heros[fiche]; if (!peutPayer(c)) return; payer(c); H.pts += Object.values(H.alloc).reduce((a, b) => a + b, 0); H.alloc = {}; },
  test: () => { S.t -= HEURE; S.exp.forEach((e) => { e.debut -= HEURE; e.fin -= HEURE; }); const R = avancer(Date.now()); afficher(); rapport(R, HEURE); return 1; },
  reset: () => { ouvrir(`<h2>Tout recommencer ?</h2><p>Ta partie en cours sera effacée.</p><div class="row">${bt('oui', 'Effacer', { c: 'x' })}${bt('fermer', 'Garder ma partie', { c: 'go x' })}</div>`); return 1; },
  oui: () => { S = nouvellePartie(); S.intro = 1; onglet = 'forge'; choix = { set: 0, slot: 'arme', type: 'marteau' }; fiche = 0; avancer(Date.now()); afficher(); intro(); return 1; },
  aller: (k) => { onglet = k; dlg.close(); }, lot: (n) => { lot = n === 'tout' ? 'tout' : +n; }, filtre: (k) => { filtre = k; },
  acheter: (k) => { acheter(k, lotAchat(k)); }, vendre: (k) => { vendre(k, lot === 'tout' ? stock(k) : lot); },
  vendreobj: (id) => { vendreObjet(id); }, racheter: () => { racheter(); }, arc: (s) => { acheterArc(+s); },
  fermer: () => { dlg.close(); return 1; },
  gear: (h, s) => { fenetreObjet(+h, s); return 1; },
  plus: (id) => { const o = S.objets[id], c = coutPlus(o); if (o.plus < plusMax() && peutPayer(c)) { payer(c); o.plus++; } return 2; },
  retremper: (id, st) => { retremper(S.objets[id], st); return 2; },
  mettre: (h, id) => { if (porteur(+id) < 0 && peutPorter(+h, S.objets[id])) S.heros[h].gear[S.objets[id].slot] = +id; return 2; },
  retirer: (h, s) => { delete S.heros[h].gear[s]; return 2; },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled || !b.dataset.a) return;
  const [a, ...args] = b.dataset.a.split(':'), r = ACTIONS[a](...args); if (r === 1) return;
  afficher(); if (r === 2 && fenetre) { const y = dlg.scrollTop; fenetreObjet(...fenetre); dlg.scrollTop = y; const n = dlg.querySelector(`[data-a="${b.dataset.a}"]`); if (n) n.focus({ preventScroll: true }); }
});
document.addEventListener('change', (e) => { if (e.target.id === 'set') { choix.set = +e.target.value; e.target.blur(); afficher(); } });

/* ---------- Démarrage ---------- */
S = charger() || nouvellePartie();
{ const parti = Date.now() - S.t, R = avancer(Date.now()), premier = !S.intro; S.intro = 1; afficher(); if (premier) intro(); else if (parti > MIN) rapport(R, parti); }
let tics = 0, afficherPlusTard = false;
setInterval(() => {
  const avant = S.t, R = avancer(Date.now()), absent = Date.now() - avant;
  if (R.change && document.activeElement !== $('set')) afficher(); else { if (R.change) afficherPlusTard = true; else if (afficherPlusTard && document.activeElement !== $('set')) { afficherPlusTard = false; afficher(); } vivant(); if (++tics % 30 === 0) sauver(); }
  if (absent > 5 * MIN && !dlg.open) rapport(R, absent);
}, 150);
addEventListener('pagehide', sauver);
