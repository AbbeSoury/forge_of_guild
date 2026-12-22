/* Vérifie la sauvegarde en ligne : node test/nuage.js
   Avec un Firebase simulé (Java et réseau nécessaires), depuis le dossier firebase :
   npx firebase-tools@15 emulators:exec --project demo-forge "node ../test/nuage.js emulateur" */
const fs = require('fs'), path = require('path');
global.verifier = (nom, ok) => { console.log((ok ? 'ok   ' : 'ÉCHEC ') + nom); if (!ok) process.exitCode = 1; };
/* Chaque appareil simulé a son propre stockage. */
const appareils = {}; let ici = 'A';
global.localStorage = { getItem: (k) => (appareils[ici] || {})[k] ?? null, setItem: (k, v) => { (appareils[ici] = appareils[ici] || {})[k] = String(v); }, removeItem: (k) => { delete (appareils[ici] || {})[k]; } };
global.passer = (n) => { ici = n; }; global.emulateur = process.argv[2] === 'emulateur';
require('./charger')(fs.readFileSync(path.join(__dirname, '..', 'js', 'nuage.js'), 'utf8') + `
;(async () => {
  const R = (...l) => ({ texte: '{}', lignee: l, maj: 'm' }), L = (o) => ({ envoi: 'b', avant: 'a', sur: 1, geste: 0, gesteAvant: 0, ...o }), est = (nom, l, r, v, vierge = false) => verifier(nom, verdict(l, r, vierge) === v);
  est('premier compte : la partie est envoyée', { envoi: '', geste: 1 }, null, 'envoyer');
  est('nouvel appareil sans partie : on prend celle en ligne', { envoi: '', geste: 1 }, R('b'), 'prendre', true);
  est('nouvel appareil avec une partie : on demande', { envoi: '', geste: 1 }, R('b'), 'choisir');
  est('rien de neuf', L(), R('b', 'a'), 'rien');
  est('le joueur a agi ici seulement', L({ geste: 1 }), R('b', 'a'), 'envoyer');
  est('un autre appareil a joué, pas celui-ci', L(), R('c', 'b'), 'prendre');
  est('les deux ont joué', L({ geste: 1 }), R('c', 'b'), 'choisir');
  est('envoi sans réponse mais arrivé, puis suivi ailleurs', L({ sur: 0, gesteAvant: 1 }), R('c', 'b', 'a'), 'prendre');
  est('envoi sans réponse et perdu : on renvoie', L({ sur: 0, gesteAvant: 1 }), R('a'), 'envoyer');
  est('envoi perdu et autre appareil : on demande', L({ sur: 0, gesteAvant: 1 }), R('c', 'a'), 'choisir');
  est('compte supprimé ailleurs', L(), null, 'parti'); est('compte supprimé pendant un envoi', L({ sur: 0 }), null, 'parti');
  verifier('sans réglage, le compte en ligne reste caché', NUAGE.cle !== '' || !nuageOuvert());
  S = nouvellePartie(0); verifier('une partie neuve est vierge', partieVierge(S)); hasard = () => 0.5; lancerForge(0, 'arme', 'marteau'); verifier('une partie commencée ne l\\'est plus', !partieVierge(S));
  if (!emulateur) return;

  Object.assign(NUAGE, { cle: 'cle', projet: 'demo-forge', identite: 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/', jetons: 'http://127.0.0.1:9099/securetoken.googleapis.com/v1/token', base: 'http://127.0.0.1:8080/v1/' });
  const refus = async (f) => { try { await f(); return ''; } catch (e) { return e.code; } }, sur = (n) => { passer(n); acces = null; lien = null; lireLien(); };
  const mail = 'forgeron' + Date.now() + '@exemple.fr';
  sur('A'); await connecter(mail, 'motdepasse', true); verifier('création du compte', !!lien.uid && !JSON.stringify(lien).includes('motdepasse'));
  verifier('pas encore de partie en ligne', await lireEnLigne() === null);
  await envoyerEnLigne('un', null); let r = await lireEnLigne(); verifier('la partie envoyée se relit', r.texte === 'un' && r.lignee[0] === lien.envoi && r.maj === lien.maj && verdict(lien, r) === 'rien');
  noterGeste(); verifier('un geste est noté', verdict(lien, r) === 'envoyer'); await envoyerEnLigne('deux', connue());
  sur('B'); verifier('mauvais mot de passe refusé', /INVALID/.test(await refus(() => connecter(mail, 'autrechose', false)))); await connecter(mail, 'motdepasse', false);
  r = await lireEnLigne(); verifier('un second appareil retrouve la partie', r.texte === 'deux' && verdict(lien, r, true) === 'prendre'); suivre(r); noterGeste(); await envoyerEnLigne('trois', connue());
  sur('A'); verifier('le jeton se renouvelle', !!(await jeton())); noterGeste(); verifier("l'avance d'un autre appareil n'est jamais écrasée", depassee({ code: await refus(() => envoyerEnLigne('faux', connue())) }) && (await lireEnLigne()).texte === 'trois');
  verifier('et le joueur choisit', verdict(lien, await lireEnLigne()) === 'choisir');
  for (let i = 0; i < 25; i++) await envoyerEnLigne('long' + i, i ? connue() : await lireEnLigne()); verifier('la lignée reste courte', (await lireEnLigne()).lignee.length === LIGNEE_MAX);
  verifier('une grande partie passe', await envoyerEnLigne('x'.repeat(400000), connue()));
  verifier('une partie démesurée est refusée', await refus(() => envoyerEnLigne('x'.repeat(950000), connue())) === 'PERMISSION_DENIED'); 
  const victime = lien.uid; sur('C'); await connecter('voleur' + mail, 'motdepasse', true); lien.uid = victime; acces.uid = victime;
  verifier('un autre joueur ne lit pas la partie', await refus(lireEnLigne) === 'PERMISSION_DENIED'); verifier('ni ne la remplace', await refus(async () => envoyerEnLigne('vol', { lignee: ['x'], maj: r.maj })) === 'PERMISSION_DENIED');
  sur('A'); const avant = lien.envoi; delier(); await connecter(mail, 'motdepasse', false); verifier('se reconnecter garde la lignée', lien.envoi === avant);
  await motDePasseOublie(mail); verifier('la suppression demande le bon mot de passe', /INVALID/.test(await refus(() => supprimerCompte('faux'))) && !!lien);
  await supprimerCompte('motdepasse'); verifier('le compte supprimé ne se rouvre pas', !lien && /INVALID|NOT_FOUND/.test(await refus(() => connecter(mail, 'motdepasse', false))));
  sur('B'); verifier('les autres appareils sont déconnectés', sessionFinie({ code: await refus(jeton) }));
})().catch((e) => { console.error(e); verifier('sans erreur', false); });`);
