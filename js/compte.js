/* L'écran du compte et le rythme des sauvegardes en ligne. Le réseau et les règles sont dans nuage.js. */
const CLE_COTE = CLE + '-mise-de-cote', RYTHME = 2 * MIN;
/* attente : la partie en ligne entre laquelle et celle d'ici le joueur doit choisir. etat : pourquoi rien n'est enregistré en ligne. */
let attente = null, etat = '', enCours = false, essai = 0;
const ETATS = {
  hors: "Le service en ligne ne répond pas. Ta partie reste enregistrée sur cet appareil, et le jeu réessaiera tout seul.",
  vieux: 'La partie en ligne vient d\'une version plus récente du jeu. Recharge la page pour la retrouver.',
  choisir: 'Tu as joué sur deux appareils à la fois. Choisis la partie à garder pour reprendre la sauvegarde en ligne.',
};
const ERREURS = {
  RESEAU: 'Le service en ligne ne répond pas. Vérifie ta connexion et réessaie.', EMAIL_EXISTS: 'Un compte existe déjà avec cet e-mail. Connecte-toi plutôt.',
  INVALID_EMAIL: "Cet e-mail n'est pas valide.", MISSING_EMAIL: 'Écris ton e-mail.', MISSING_PASSWORD: 'Écris ton mot de passe.',
  WEAK_PASSWORD: 'Ce mot de passe est trop court.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'Ce mot de passe est trop simple.',
  INVALID_LOGIN_CREDENTIALS: "L'e-mail ou le mot de passe n'est pas le bon.", INVALID_PASSWORD: "L'e-mail ou le mot de passe n'est pas le bon.", EMAIL_NOT_FOUND: "L'e-mail ou le mot de passe n'est pas le bon.",
  TOO_MANY_ATTEMPTS_TRY_LATER: "Trop d'essais. Attends quelques minutes.", USER_DISABLED: 'Ce compte est désactivé.', QUOTA_EXCEEDED: "Trop d'essais. Attends quelques minutes.",
};
const erreurTxt = (e) => ERREURS[e.code] || "Le service en ligne a refusé. Réessaie plus tard.";
const etatTxt = () => ETATS[attente ? 'choisir' : etat] || (lien.t ? `Dernière sauvegarde en ligne : ${new Date(lien.t).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}.` : 'Première sauvegarde en cours.');

/* ---------- Synchroniser ---------- */
function installer(s) {
  if (!gele) { sauver(); if (gele) return false; }
  gele = ''; S = s; S.intro = 1; auDebut(); const parti = Date.now() - S.t, R = avancer(Date.now()); if (R.poincons.length && maitreGuilde()) maitreAVoir = true;
  if (dlg.open) dlg.close(); afficher(); haut(); if (gele) return false; if (parti > MIN) rapport(R, parti); return true;
}
const mettreDeCoteEnLigne = (texte) => { try { localStorage.setItem(CLE_COTE, texte); } catch (e) { /* stockage indisponible */ } };
const tropRecente = (texte) => { try { return JSON.parse(texte).v > nouvellePartie(0).v; } catch (e) { return false; } };
/* relire : demander d'abord au serveur ce qu'il a. Sinon on envoie, et c'est lui qui refuse si un autre appareil a joué. */
async function synchro(relire = true, force = false) {
  if (!nuageOuvert() || gele || enCours || attente || !lireLien()) return;
  enCours = true; essai = Date.now(); const uid = lien.uid, la = () => lien && lien.uid === uid && !gele;
  try {
    let R = relire ? null : connue(), lu = !!R, fait = false;
    for (let n = 0; n < 3 && !fait; n++) {
      if (!lu) { R = await lireEnLigne(); if (!la()) return; }
      let v = verdict(lien, R, partieVierge(S)); fait = true; if (v === 'rien' && (force || Date.now() - lien.t > HEURE)) v = 'envoyer';
      if (v === 'rien') { if (!lien.sur) suivre(R); else { lien.maj = R.maj; garderLien(); } etat = ''; }
      else if (v === 'parti') { delier(false); dire("Ce compte a été supprimé. Ta partie reste sur cet appareil."); }
      else if (v === 'envoyer') { sauver(); if (gele) return; try { await envoyerEnLigne(JSON.stringify(S), R); etat = ''; } catch (e) { if (!depassee(e)) throw e; fait = lu = false; } }
      else if (tropRecente(R.texte)) etat = 'vieux';
      else { const l = lireTexte(R.texte); if (v === 'choisir' || !l) attente = { R, s: l && l.s }; else if (installer(l.s)) { suivre(R); etat = ''; dire('Ta partie en ligne est à jour sur cet appareil.'); } }
    }
  } catch (e) {
    if (!la()) return; if (e.code === 'UNAUTHENTICATED') acces = null;
    if (sessionFinie(e)) { delier(); dire('Ton compte est déconnecté. Reconnecte-toi pour sauvegarder en ligne.'); } else etat = 'hors';
  } finally { enCours = false; peindre(); }
}
function choisir() {
  const { s } = attente;
  ouvrir(`<h2>Quelle partie garder ?</h2><p>${s ? "La partie de cet appareil et celle de ton compte ont chacune avancé de leur côté." : "La partie de ton compte n'a pas pu être lue."} Celle que tu ne gardes pas est mise de côté sur cet appareil.</p>
    ${s ? `<div><h3>En ligne</h3><p>${resume(s)}</p></div>` : ''}<div><h3>Sur cet appareil</h3><p>${resume(S)}</p></div>
    <div class="row">${s ? bt('compteprendre', 'Prendre celle en ligne', { c: 'x' }) : ''}${bt('comptegarder', "Garder celle d'ici", { c: 'x' })}${bt('fermer', 'Décider plus tard', { c: 'go x' })}</div>`); vuChoix = attente;
}
let vuChoix = null;

/* ---------- Écran ---------- */
const champ = (id, nom, type, auto, x = '') => `<label class="champ" for="${id}"><span>${nom}</span><input id="${id}" type="${type}" autocomplete="${auto}" required ${x}></label>`;
const lienBt = (a, t) => bt(a, t, { c: 'x', x: 'type="button"' });
const messageCompte = (t, mal) => { const m = $('mcompte'); if (m) { m.className = mal ? 'no' : 'ok'; m.textContent = t; } };
function formulaire(mode, email = '') {
  const neuf = mode === 'creer', sup = mode === 'supprimer';
  ouvrir(`<h2>${neuf ? 'Créer mon compte' : sup ? 'Supprimer mon compte' : 'Me connecter'}</h2>
    <p>${sup ? 'Ton compte et ta partie en ligne seront effacés pour toujours. La partie de cet appareil reste.' : 'Ta partie est enregistrée en ligne, et tu la retrouves sur tous tes appareils avec le même compte.'}</p>
    <form id="fcompte" data-mode="${mode}">${sup ? '' : champ('email', 'E-mail', 'email', 'username')}${champ('passe', neuf ? 'Mot de passe (8 caractères ou plus)' : 'Mot de passe', 'password', neuf ? 'new-password' : 'current-password', neuf ? 'minlength="8"' : '')}
    <p id="mcompte" role="status"></p><div class="row"><button class="${sup ? '' : 'go'} x" type="submit">${neuf ? 'Créer mon compte' : sup ? 'Supprimer pour toujours' : 'Me connecter'}</button>${lienBt('fermer', 'Annuler')}</div></form>
    ${neuf ? `<p><small class="soft">Ton e-mail sert seulement à te connecter et à changer un mot de passe oublié. Il est gardé par Firebase, un service de Google, et tu peux supprimer ton compte quand tu veux.</small></p>` : ''}
    ${sup ? '' : `<div class="row">${neuf ? lienBt('compte:entrer', "J'ai déjà un compte") : lienBt('compte:creer', 'Créer un compte') + lienBt('compteoubli', 'Mot de passe oublié')}</div>`}`);
  if (!sup) $('email').value = email;
}
function fenetreCompte() {
  let cote = false; try { cote = !!localStorage.getItem(CLE_COTE); } catch (e) { /* stockage indisponible */ }
  ouvrir(`<h2>Mon compte</h2><p>Connecté avec <b id="cemail"></b>.</p><p id="cetat" role="status"></p>
    <div class="row">${attente ? bt('comptechoisir', 'Choisir la partie à garder', { c: 'go x' }) : bt('comptesynchro', 'Sauvegarder maintenant', { c: 'go x' })}${bt('fermer', 'Fermer', { c: 'x' })}</div>
    <div class="row">${cote ? bt('comptecote', 'Revoir la partie mise de côté', { c: 'x' }) : ''}${bt('comptesortir', 'Me déconnecter', { c: 'x' })}${bt('compte:supprimer', 'Supprimer mon compte', { c: 'x' })}</div>`);
  $('cemail').textContent = lien.email; peindre();
}
function peindre() {
  const b = $('compte'); if (b) { b.hidden = !nuageOuvert(); b.textContent = !lien ? 'Sauvegarder en ligne' : attente ? 'Mon compte : partie à choisir' : etat ? 'Mon compte : hors ligne' : 'Mon compte'; }
  const r = $('reglages'), t = lien && (attente ? ', partie à choisir' : etat ? ', compte hors ligne' : ''); r.classList.toggle('alerte', !!t); r.setAttribute('aria-label', 'Paramètres et journal' + (t || ''));
  if ($('cetat') && lien) $('cetat').textContent = enCours ? 'Sauvegarde en cours…' : etatTxt();
}
Object.assign(ACTIONS, {
  compte: (mode) => { if (gele) return 1; lireLien(); if (mode === 'supprimer' ? lien : !lien) formulaire(mode || 'creer', $('email') ? $('email').value : ''); else fenetreCompte(); return 1; },
  comptesynchro: () => { synchro(true, true); peindre(); return 1; }, comptechoisir: () => { choisir(); return 1; },
  comptesortir: () => { delier(); attente = null; etat = ''; dlg.close(); peindre(); dire('Tu es déconnecté. Ta partie reste sur cet appareil.'); return 1; },
  compteoubli: () => {
    const email = $('email').value.trim(); if (!email) { messageCompte("Écris d'abord ton e-mail.", true); $('email').focus(); return 1; }
    motDePasseOublie(email).then(() => messageCompte('Si un compte existe avec cet e-mail, un message vient de partir pour changer le mot de passe. Regarde aussi dans les indésirables.'), (e) => messageCompte(erreurTxt(e), true)); return 1;
  },
  compteprendre: () => {
    if (!attente || !lireLien()) return 1; const { R, s } = attente, ici = JSON.stringify(S);
    if (installer(s)) { attente = null; etat = ''; mettreDeCoteEnLigne(ici); suivre(R); dire('Ta partie en ligne est sur cet appareil.'); synchro(); } peindre(); return 1;
  },
  comptegarder: () => {
    if (!attente || !lireLien()) return 1; const { R } = attente; attente = null; mettreDeCoteEnLigne(R.texte); dlg.close();
    /* La partie d'ici devient la suite de celle en ligne ; si un autre appareil a encore joué, on redemandera. */
    Object.assign(lien, { envoi: R.lignee[0], sur: 1, lignee: R.lignee, maj: R.maj, geste: 1, gesteAvant: 0 }); garderLien(); synchro(false).then(() => { if (lien && !etat && !attente) dire('Ta partie est enregistrée en ligne.'); }); return 1;
  },
  comptecote: () => {
    let t = ''; try { t = localStorage.getItem(CLE_COTE) || ''; } catch (e) { /* stockage indisponible */ } importee = lireTexte(t); if (!importee) { dire("Cette partie n'a pas pu être lue."); return 1; }
    confirmer('Reprendre la partie mise de côté ?', `<p>Partie du ${resume(importee.s)}</p><p>Elle remplacera ta partie actuelle, ici et en ligne. Exporte d'abord celle-ci si tu veux y revenir.</p>`, 'remplacer', 'Reprendre', 'Annuler'); return 1;
  },
});
UNE_FOIS.push('compteprendre', 'comptegarder', 'comptesortir', 'compteoubli');
let formEnCours = false;
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'fcompte') return; e.preventDefault(); if (formEnCours) return;
  const f = e.target, mode = f.dataset.mode, passe = $('passe').value, email = mode === 'supprimer' ? '' : $('email').value.trim(); formEnCours = true; messageCompte('Un instant…');
  try {
    if (mode === 'supprimer') { await supprimerCompte(passe); attente = null; etat = ''; if (f.isConnected) dlg.close(); dire('Ton compte et ta partie en ligne sont supprimés.'); } else {
      await connecter(email, passe, mode === 'creer'); attente = null; etat = ''; if (f.isConnected) dlg.close(); peindre(); await synchro();
      if (lien && !attente && !etat) dire('Ta partie est enregistrée en ligne.');
    }
  } catch (x) { if (f.isConnected) messageCompte(erreurTxt(x), true); } finally { formEnCours = false; peindre(); }
});

/* ---------- Rythme ---------- */
/* On envoie toutes les deux minutes si le joueur a agi, et en quittant la page. On relit en y revenant : un autre appareil a pu jouer. */
const aEnvoyer = () => !!lireLien() && (lien.geste || !lien.sur);
document.addEventListener('visibilitychange', () => { if (!document.hidden) synchro(); else if (nuageOuvert() && aEnvoyer()) synchro(false); });
addEventListener('pagehide', () => { if (nuageOuvert() && aEnvoyer()) synchro(false); });
addEventListener('online', () => synchro());
setInterval(() => {
  if (!nuageOuvert() || gele || document.hidden) return;
  if (attente && attente !== vuChoix && !dlg.open && !occupe()) choisir();
  if (Date.now() - essai > RYTHME && lireLien() && (aEnvoyer() || etat || Date.now() - lien.t > HEURE)) synchro(!lien.sur || !!etat);
}, 1000);
lireLien(); peindre(); synchro();
