/* La partie en ligne : compte et sauvegarde chez Firebase, sans affichage. L'écran est dans compte.js.
   Ces deux valeurs sont publiques : ce sont les règles de firebase/firestore.rules qui protègent les parties. Vides, le compte en ligne n'apparaît pas. */
const NUAGE = {
  cle: 'AIzaSyCr4qfpdud0AoZ-7qzYdHAfKraBcWe5oxQ', projet: 'forge-guild',
  identite: 'https://identitytoolkit.googleapis.com/v1/', jetons: 'https://securetoken.googleapis.com/v1/token', base: 'https://firestore.googleapis.com/v1/',
};
const CLE_LIEN = 'forge-guilde-lien', LIGNEE_MAX = 20, DELAI_RESEAU = 15000;
const nuageOuvert = () => !!(NUAGE.cle && NUAGE.projet);

/* Le lien entre cet appareil et le compte.
   envoi : numéro du dernier envoi tenté ou de la dernière partie reçue ; sur : le serveur l'a confirmé.
   geste : le joueur a agi depuis ; gesteAvant : il avait agi avant un envoi encore incertain. maj : version du serveur que l'on remplace. */
let lien = null;
const SANS_LIGNEE = { envoi: '', avant: '', sur: 0, geste: 1, gesteAvant: 0, maj: '', lignee: [], t: 0 };
const lireLien = () => { try { lien = JSON.parse(localStorage.getItem(CLE_LIEN)); } catch (e) { /* stockage indisponible : le lien reste en mémoire */ } if (!lien || !lien.uid || !lien.relance) lien = null; return lien; };
const garderLien = () => { try { if (lien) localStorage.setItem(CLE_LIEN, JSON.stringify(lien)); else localStorage.removeItem(CLE_LIEN); } catch (e) { /* stockage indisponible */ } };
/* Se déconnecter garde le lien de côté : au retour sur le même compte, on sait encore que la partie d'ici en vient. */
const mettreAncien = (x) => { try { if (x) localStorage.setItem(CLE_LIEN + '-ancien', JSON.stringify(x)); else localStorage.removeItem(CLE_LIEN + '-ancien'); } catch (e) { /* stockage indisponible */ } };
const lireAncien = () => { try { return JSON.parse(localStorage.getItem(CLE_LIEN + '-ancien')); } catch (e) { return null; } };
const delier = (garder = true) => { mettreAncien(garder && lien ? { ...lien, relance: '' } : null); lien = null; acces = null; garderLien(); };
/* Le joueur vient de changer sa partie. */
function noterGeste() { if (!nuageOuvert() || !lireLien() || lien.geste) return; lien.geste = 1; garderLien(); }
/* Cet appareil repart d'une partie sans rapport avec celle du compte. */
function oublierLignee() { mettreAncien(null); if (!nuageOuvert() || !lireLien()) return; Object.assign(lien, SANS_LIGNEE); garderLien(); }

/* Une partie où rien n'a encore été fait : on peut la remplacer sans demander. */
const partieVierge = (s) => s.nid === 1 && !s.exp.length && !s.file.length && !Object.keys(s.victoires).length && !Object.keys(s.am).length;

/* Que faire de la partie en ligne (R, ou null s'il n'y en a pas) ?
   'envoyer' : la nôtre en est la suite. 'prendre' : elle est la suite de la nôtre. 'choisir' : les deux ont avancé. 'parti' : le compte a été supprimé. */
function verdict(l, R, vierge) {
  if (!R) return l.envoi && (l.sur || l.avant) ? 'parti' : 'envoyer';
  if (!l.envoi) return vierge ? 'prendre' : 'choisir';
  if (R.lignee[0] === l.envoi) return l.geste ? 'envoyer' : 'rien';
  const recu = l.sur || R.lignee.includes(l.envoi);
  if (!recu && R.lignee[0] === l.avant) return 'envoyer';
  return l.geste || (!recu && l.gesteAvant) ? 'choisir' : 'prendre';
}

/* ---------- Réseau ---------- */
class ErreurNuage extends Error { constructor(code) { super(code); this.code = code; } }
async function appeler(url, o = {}) {
  const c = new AbortController(), fin = setTimeout(() => c.abort(), DELAI_RESEAU); let r, x = {};
  try { r = await fetch(url, { ...o, signal: c.signal }); x = await r.json().catch(() => ({})); } catch (e) { throw new ErreurNuage('RESEAU'); } finally { clearTimeout(fin); }
  if (r.ok) return x;
  const e = (Array.isArray(x) ? x[0] : x).error || {}; throw new ErreurNuage(String((o.base ? e.status : e.message) || r.status).split(' ')[0]);
}
const poster = (chemin, corps, entetes = {}) => appeler(`${NUAGE.identite}accounts:${chemin}?key=${NUAGE.cle}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...entetes }, body: JSON.stringify(corps) });

/* Le jeton d'accès dure une heure et reste en mémoire. Seul le jeton de relance est gardé dans le navigateur, jamais le mot de passe. */
let acces = null;
const retenir = (uid, id, dure) => { acces = { uid, id, fin: Date.now() + dure * 1000 - 5 * 60000 }; };
async function jeton() {
  if (acces && acces.uid === lien.uid && Date.now() < acces.fin) return acces.id;
  const l = lien, x = await appeler(`${NUAGE.jetons}?key=${NUAGE.cle}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: l.relance }) });
  if (lien && lien.uid === l.uid) { lien.relance = x.refresh_token; garderLien(); }
  retenir(l.uid, x.id_token, +x.expires_in); return x.id_token;
}
/* Ces refus disent que la session n'existe plus : il faut se reconnecter. */
const sessionFinie = (e) => ['TOKEN_EXPIRED', 'USER_DISABLED', 'USER_NOT_FOUND', 'INVALID_REFRESH_TOKEN'].includes(e.code);

async function connecter(email, passe, nouveau) {
  const x = await poster(nouveau ? 'signUp' : 'signInWithPassword', { email, password: passe, returnSecureToken: true });
  retenir(x.localId, x.idToken, +x.expiresIn); const a = lireAncien();
  lien = { ...SANS_LIGNEE, ...(a && a.uid === x.localId && !partieVierge(S) ? a : {}), uid: x.localId, email: x.email || email, relance: x.refreshToken, geste: 1 }; mettreAncien(null); garderLien();
}
const motDePasseOublie = (email) => poster('sendOobCode', { requestType: 'PASSWORD_RESET', email }, { 'X-Firebase-Locale': 'fr' });
/* Le mot de passe est redemandé : le service refuse de supprimer un compte sur une session ancienne. */
async function supprimerCompte(passe) {
  const x = await poster('signInWithPassword', { email: lien.email, password: passe, returnSecureToken: true });
  await appeler(adresse(x.localId), { base: 1, method: 'DELETE', headers: { Authorization: `Bearer ${x.idToken}` } });
  await poster('delete', { idToken: x.idToken }); delier(false);
}

const documents = () => `projects/${NUAGE.projet}/databases/(default)/documents`, adresse = (uid) => `${NUAGE.base}${documents()}/parties/${uid}`;
/* La partie en ligne : { texte, lignee, maj }, ou null. La lignée est la suite des derniers envois, le plus récent d'abord. */
async function lireEnLigne() {
  try {
    const x = await appeler(adresse(lien.uid), { base: 1, headers: { Authorization: `Bearer ${await jeton()}` }, cache: 'no-store' }), f = x.fields || {};
    return { texte: (f.texte || {}).stringValue || '', lignee: (((f.lignee || {}).arrayValue || {}).values || []).map((v) => v.stringValue), maj: x.updateTime };
  } catch (e) { if (e.code === 'NOT_FOUND') return null; throw e; }
}
/* Remplace la partie en ligne R (ou null) par ce texte. Le serveur refuse si elle a changé entre-temps : on n'écrase jamais l'avance d'un autre appareil. */
async function envoyerEnLigne(texte, R) {
  const uid = lien.uid, id = await jeton(); if (!lien || lien.uid !== uid) return false;
  const envoi = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), lignee = [envoi, ...(R ? R.lignee : [])].slice(0, LIGNEE_MAX);
  /* Noté avant de partir : si la page se ferme sans réponse, la lignée dira si l'envoi est arrivé. */
  Object.assign(lien, { avant: R ? R.lignee[0] : '', envoi, sur: 0, gesteAvant: lien.geste || (lien.gesteAvant && !lien.sur) ? 1 : 0, geste: 0 }); garderLien();
  const fields = { texte: { stringValue: texte }, lignee: { arrayValue: { values: lignee.map((v) => ({ stringValue: v })) } } };
  const corps = JSON.stringify({ writes: [{ update: { name: `${documents()}/parties/${uid}`, fields }, currentDocument: R ? { updateTime: R.maj } : { exists: false } }] });
  /* Un navigateur refuse de finir après la fermeture un envoi de plus de 64 Ko. */
  const x = await appeler(`${NUAGE.base}${documents()}:commit`, { base: 1, method: 'POST', headers: { Authorization: `Bearer ${id}`, 'Content-Type': 'application/json' }, body: corps, keepalive: new TextEncoder().encode(corps).length < 60000 });
  if (!lien || lien.uid !== uid) return false;
  if (lien.envoi === envoi) { Object.assign(lien, { sur: 1, gesteAvant: 0, maj: x.writeResults[0].updateTime, lignee, t: Date.now() }); garderLien(); }
  return true;
}
/* Cet appareil joue maintenant la partie en ligne R. */
function suivre(R) { Object.assign(lien, { envoi: R.lignee[0], sur: 1, geste: 0, gesteAvant: 0, maj: R.maj, lignee: R.lignee, t: Date.now() }); garderLien(); }
/* La version en ligne telle qu'on la connaît, pour envoyer sans relire. */
const connue = () => (lien && lien.sur && lien.envoi ? { lignee: lien.lignee, maj: lien.maj } : null);
const depassee = (e) => ['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'NOT_FOUND', 'ABORTED'].includes(e.code);
