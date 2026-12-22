/* Sprites en pixel art. Chaque lettre est une couleur de la palette, "." est transparent.
   "miroir" : on ne dessine que la moitié gauche, la droite est son reflet. */
const PAL = {
  o: '#1c1420', w: '#fdf6e3', W: '#c9c2b8', g: '#8b8f9c', G: '#565b6b', k: '#33303f',
  s: '#f2bd94', S: '#cf8c66', h: '#7a2f1c', H: '#561d14', c: '#d8842c', d: '#a35a1c',
  b: '#6b4226', B: '#472a1a', l: '#3b3247', r: '#d9402f', R: '#972235', p: '#f0a3a0',
  y: '#ffd95a', Y: '#f2a13a', f: '#ff7b2e', e: '#1c1420', n: '#8a6a58', N: '#5f4740',
  a: '#a8e6ea', A: '#5fb3c4', t: '#3e9c74', T: '#24694f', v: '#7b4a8c', V: '#4f2d63', i: '#7ff0c0',
  m: '#c4ccd6', M: '#7f8a9c',
};
const miroir = (rows) => rows.map((r) => r + [...r].reverse().join(''));

const HERO = miroir([
  '....oooo', '...ohhhh', '..ohhhhh', '..ohhsss', '..ohsses', '..ohsses', '...ossss', '..oocSSc',
  '.occcccc', '.ocdcccc', '.osodccc', '.osobbby', '..oodccc', '...odddo', '...ollo.', '...oooo.']);
const LONGS = miroir(['........', '........', '.o......', '.oh.....', '.oh.....', '.oh.....', '.ohh....', '.ohh....', '..h.....']);
const BARBE = miroir(['........', '........', '........', '........', '........', '....h...', '....hhhh', '.....hhh', '......hh']);
const CASQUE = miroir(['....oooo', '...occcc', '..occccy', '..ocdddd', '..oc....', '..oc....', '..oo....']);

const ARMES = {
  epee: ['...oo', '..owo', '..owo', '..cwo', '..cwo', '..cwo', '..cwo', '.occo', 'ooooo', 'obbbo', '..bo.', '..oo.'],
  marteau: ['ooooo', 'ocwco', 'occco', 'odddo', 'ooooo', '..bo.', '..bo.', '..bo.', '..bo.', '..bo.', '..bo.', '..oo.'],
  lance: ['..o..', '.owo.', '.oco.', 'occdo', '.odo.', '..b..', '..b..', '..b..', '..b..', '..b..', '..b..', '..b..', '..b..'],
  arc: ['.oo..', '..coo', '..wco', '..w.c', '..w.c', '..w.c', '..w.c', '..w.c', '..wco', '..coo', '.oo..'],
};
Object.assign(ARMES, {
  hache: ['.ooo.', 'occco', 'owccb', 'owccb', 'occdb', '.oobo', '..bo.', '..bo.', '..bo.', '..bo.', '..bo.', '..oo.'],
  dague: ['.....', '.....', '.....', '..o..', '.owo.', '.owo.', '.cwo.', '.cwo.', 'ooooo', '.obo.', '.obo.', '..o..'],
  baton: ['.ooo.', 'occwo', 'occco', 'oddco', '.ooo.', '..b..', '..b..', '..b..', '..b..', '..b..', '..b..', '..b..', '..b..'],
  masse: ['.o.o.', 'ocwco', '.occo', 'occdo', '.odo.', '..bo.', '..bo.', '..bo.', '..bo.', '..bo.', '..bo.', '..oo.'],
});
const CHAPEAU = miroir(['.......o', '......oc', '.....occ', '....occc', '...occcc', 'ooodddyy', 'occccccc', '.ooooooo']);
const CAPUCHE = miroir(['....oooo', '...occcc', '..occccc', '..occ...', '..oc....', '..oc....', '..occ...', '...occcc']);
const OBJETS = {
  arme: ['............oooo', '...........owwco', '..........owwcco', '.........owwcco.', '........owwcco..', '.......owwcco...', '......owwcco....', '.o...owwcco.....',
    'oyo.owwcco......', 'oyyowwcco.......', '.oyyocco........', '..oyyoo.........', '..obyyo.........', '.obboyyo........', 'obbo.ooo........', 'ooo.............'],
  heaume: miroir(['.......o', '....oooy', '...occcy', '..occwcy', '.occwccc', '.occcccc', '.occcccc', 'occddddd', 'ocdooooo', 'ocdoooof', 'ocdooooo', 'occddddo', '.occccdo', '.occcddo', '..oocddo', '....oooo']),
  armure: miroir(['........', '..ooo...', '.occcoo.', 'occwccoo', 'occwcccc', 'ocddcccc', 'ocdodccc', '.oo.ocwc', '....occy', '....occy', '....occc', '....obbb', '....occd', '...occcd', '...ocddo', '...ooooo']),
  bottes: ['................', '..oooo...oooo...', '..occo...occo...', '..owco...owco...', '..occo...occo...', '..owco...owco...', '..occo...occo...', '..oydo...oydo...',
    '..occo...occo...', '..owccoo.owccoo.', '..occcccooccccco', '..odddddoodddddo', '..ooooooooooooo.'],
  anneau: miroir(['......oo', '.....oii', '....oiiw', '....oiii', '.....oii', '...ooyoo', '..oyyooo', '.oyyo...', '.oyo....', 'oyyo....', 'oyo.....', 'oyyo....', '.oyo....', '.oYYo...', '..oYYYoo', '...oooYY']),
  amulette: miroir(['..oooooo', '.oyyyyyy', 'oyyooooo', 'oyo.....', 'oyo.....', 'oyyo....', '.oyyo...', '..oyyo..', '...oyyoo', '....oyyo', '.....ooc', '....oYcc', '....oYcw', '....oYcc', '.....oYY', '......oo']),
  ceinture: ['................', '................', '................', '................', '.....oooooo.....', 'ooooooyyyyoooooo', 'occcooyddyocccco', 'ocwccoydwyoccwco', 'occcooyddyocccco', 'odddooyyyyoddddo', 'oooooooooooooooo', '................'],
};
const MONSTRES = {
  rat: ['.........oo.....', '..oo....onno....', '.onpo..onnno.oo.', '.onnooonnnnoonpo', '..onnnnnnnnnnppo', '.onnnnnnnnnnnnoo', '.onnnnnnnnnryno.', 'oNnnnnnnnnnnnnno',
    'oNNnnnnnnnnnnnpo', 'oNNNnnnnnnnoowo.', '.oNNoooonnoo....', 'poo.opo.oopo....', 'p...oo...oo.....', '.pp.............'],
  os: miroir(['....oooo', '...owwww', '..owwwww', '..owoowW', '..owrowW', '..owwwwo', '...owWwW', '...oowow', '..o.oooo', '.owoowww', '.owoooow', '.owoowww', '..o.oooW', '...oowwo', '...owoo.', '..owwo..']),
  loup: ['............o.o.', '...........oaoao', '...........oaaao', '..........oaaryo', '.oo......oaaaaao', 'oaao..ooooaaaaao', 'oaAaooaaaaaaaooo', '.oAaaaaaaaaaAwo.',
    '..ooaaaaaaaaAo..', '...oAaaaaaaaAo..', '...oAAaAAAaaAo..', '...oAoAooooAoAo.', '..oAooAo..oAooAo', '..oao.oao.oao.oa', '..ooo.ooo.ooo.oo'],
  araignee: miroir(['..oo....', '.ovo..oo', '.oo.oovv', 'oo.ovvvv', 'ovoovvvr', '.oVovvrr', '..oovvvr', '.ooovvvv', 'ovVoVVVV', 'oo.oVVry', 'oo.ooVyy', 'ovooVVVV', 'ov.ovoVV', '.o.ov.ow', '...oo..o']),
  spectre: miroir(['....oooo', '...oaaaa', '..oaawaa', '..oaaaaa', '.oaaooaa', '.oaaooaa', '.oaaaaaa', 'ooaaaaao', 'oaaaaaoo', 'oaoaaaoo', 'oo.oaaaa', '...oaaAA', '...oaAAA', '...oAAoA', '...oAo.o', '....o...']),
  golem: miroir(['....oooo', '...onnnn', '...onnNN', '...onyfN', 'ooooonnn', 'onnnooon', 'onNnnnnn', 'onNNnnnf', 'oNNonnff', 'onnonnnf', 'onnooNnn', 'onnooNNN', 'oNNoonno', '.oo.onNo', '...onnNo', '...ooooo']),
  salamandre: ['..........y.....', '.....y...yf.....', '...y.f.yyfooo...', '...f.ffffofffoo.', '.y.fffffffffffo.', '.fofffffffffoffo', 'offffffffffffffo', 'offoYYfffYYYYoo.',
    'ofo.oYYYYYYooo..', 'ofo.ofoooofo....', '.offooffo.offo..', '..offooo..ooo...', '...ooo..........'],
  dragon: ['..............y..y......', '......oo......oyoyo.....', '.....oRRo....ottttto....', '....oRRRRo..ottttttto...', '...oRRrRRRo.otttyottto..', '..oRRrrRRRRootttoottttoo', '..oRrrrrRRRotttttttttTto',
    '.oRRrrrrrRRottttttttwowo', '.oRroorrrRRotttoooooooo.', 'oRo..oorrRoottto........', 'oo.....oooottttyo.......', '.o....ottttttttyyo......', 'oto..otttttttttyyo......', 'otto.otttttttttyyo......',
    '.ottottttTttttyyyo......', '..oTttttTTtttyyyo.......', '...oooTTTottooooo.......', '.....otto.ottto.........', '.....owoo.owowo.........', '.....ooo..ooooo.........'],
};
Object.assign(MONSTRES, {
  gobelin: miroir(['........', '........', '....oooo', '...otttt', 'oo.otttt', 'ottotyet', '.otttyet', '..oottTt', '...ottww', '....oTTT', '...obbbb', '..otobbb', '..ottobb', '...ooBBB', '...otto.', '...oooo.']),
  gelee: miroir(['........', '........', '........', '.....ooo', '...ooiii', '..oiiwwi', '.oiiwwii', '.oiiiiii', 'oiiieeii', 'oiiieeii', 'oiiiiiii', 'oitiiiee', 'otttiiii', 'ottttttt', '.ooTTTTT', '...ooooo']),
  orc: miroir(['....oooo', '...oTTTT', '...oTttt', '..ootret', '..oTttTt', '..oTwttt', '...owTTT', '.oooTTTT', 'oggooGGG', 'oGgoGgGG', 'ottoGGgG', 'ottobbby', '.owoBBBB', '..ooBBBB', '...oTTo.', '...oooo.']),
  triton: miroir(['.......o', '......oY', '....ooYY', '..o.oAAA', '.oYoAaaa', '.oYoAwea', '..ooAwea', '...oAaaa', '....oaRR', '..ooAAaa', '.oAAoaaw', 'oAAoAaww', 'ooo.oAaw', '....oAAa', '..ooAAoo', '..oYYo..']),
  chauvesouris: miroir(['........', '..o...o.', '.ovo.ovo', '.ovvoovv', 'ovvVovvv', 'ovVVovry', 'ovVVvvvv', 'oVVVvvvw', 'oVoVVvvo', 'oo.oVVvv', 'o...oVVV', '.....oVV', '......oV', '.....owo', '......o.', '........']),
  momie: miroir(['....oooo', '...owwww', '...oWWWW', '...owoyo', '...oWooo', '...owwww', '....oWWW', '..oowwww', '.owwWWWW', '.oWowwww', 'owwoWWWW', 'oWo.owww', 'owo.oWWW', '.o..owwo', '...oWWo.', '...oooo.']),
  oeil: miroir(['..o...oo', '.ovo.ovv', '.ovoovvv', '..ovvvww', '..ovwwww', '.ovwwwff', '.ovwwfff', '.ovwwffe', '.ovwwffe', '.ovwwwff', '..ovwwww', '..oVvvww', '.oVoVVvv', '.oVo.oVV', 'oVo..oVo', 'oo...oVo']),
  demon: miroir(['.oo.....', '.oyo.ooo', '.oyyorrr', '..oyrrrr', '...orrrr', 'o..orwyr', 'oo.orrrr', 'oRo.orww', 'oRRoorrr', 'oRRRrrrr', 'oRoorrYY', 'oo.orrYY', '...oorrY', '...oRRRR', '...oRRo.', '...oooo.']),
});
const COURONNE = ['y..y..y', 'yy.y.yy', 'yyryryy', 'YYYYYYY'];
const FORGERON = miroir(['....oooo', '...oSsss', '..oSssss', '..ohhsss', '..ohsses', '..ohsses', '..ohhhhs', '..ohhhhh', '.owohhhh', 'owwbohhh', 'owwbbohh', 'osobbbbb', 'osobbbbb', '.oobBBBB', '...olllo', '...oooo.']);

const cache = {};
/* Dessine un sprite une fois sur un petit canvas. "teinte" remplace des couleurs : {c:'#...'} */
function sprite(rows, teinte = {}, retourne = false) {
  const cle = rows.join() + JSON.stringify(teinte) + retourne;
  if (cache[cle]) return cache[cle];
  const cv = document.createElement('canvas');
  cv.width = Math.max(...rows.map((r) => r.length)); cv.height = rows.length;
  const x = cv.getContext('2d');
  if (retourne) { x.translate(cv.width, 0); x.scale(-1, 1); }
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = teinte[ch] || PAL[ch]; x.fillRect(i, j, 1, 1); } }));
  return (cache[cle] = cv);
}
/* Héros habillé : l'équipement porté change ses couleurs. pieces = {arme:[clair,foncé], ...} */
function heros(def, pieces = {}) {
  const cle = 'H' + JSON.stringify([def, pieces]);
  if (cache[cle]) return cache[cle];
  const cv = document.createElement('canvas'); cv.width = 22; cv.height = 18;
  const x = cv.getContext('2d'), a = pieces.armure, t = { h: def.cheveux, c: a ? a[0] : def.habit[0], d: a ? a[1] : def.habit[1] };
  if (pieces.bottes) t.l = pieces.bottes[0];
  x.drawImage(sprite(HERO, t), 0, 2);
  if (def.barbe) x.drawImage(sprite(BARBE, t), 0, 2);
  if (!pieces.heaume && def.coiffe) x.drawImage(sprite(def.coiffe === 'chapeau' ? CHAPEAU : CAPUCHE, { c: def.habit[0], d: def.habit[1] }), 0, def.coiffe === 'chapeau' ? -1 : 2);
  if (pieces.heaume) x.drawImage(sprite(CASQUE, { c: pieces.heaume[0], d: pieces.heaume[1] }), 0, 2);
  if (def.longs) x.drawImage(sprite(LONGS, t), 0, 2);
  if (def.sansArme) return (cache[cle] = cv);
  const w = pieces.arme || ['#b08a63', '#7d5c3e'];
  x.drawImage(sprite(ARMES[def.arme], { c: w[0], d: w[1], w: pieces.arme ? '#fdf6e3' : '#cfae88' }), 15, 3);
  x.fillStyle = PAL.o; x.fillRect(14, 12, 3, 3); x.fillStyle = PAL.s; x.fillRect(15, 12, 2, 2);
  return (cache[cle] = cv);
}
const urls = new Map();
const url = (cv) => { if (!urls.has(cv)) urls.set(cv, cv.toDataURL()); return urls.get(cv); };
const img = (cv, taille, cls = '') => `<img class="px ${cls}" src="${url(cv)}" alt="" style="width:${cv.width * taille}px;height:${cv.height * taille}px">`;
