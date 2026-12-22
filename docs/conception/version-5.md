# Version 5 : la marque du forgeron

## 1. Intention

Forger devient une décision (quelle façon, pour qui, vite ou lentement ?), chaque visite a un but court (les commandes) et la partie un but long (les poinçons). La durée visée ne change pas : 17 à 27 jours à 5 visites par jour, 26 à 31 à 2.

Déblocages : façons à la crypte (`S.ouvert >= 3`), commandes aux égouts (`S.ouvert >= 4`), forge lente avec l'établi, poinçons dès la menace 4.

## 2. Règles et contenu

### A. Façons et types d'arme

Une façon **ajoute ou retire au poids `p` de l'emplacement**, sans le multiplier : l'échange est le même sur une arme et sur une armure. Le bon choix dépend donc du héros et du donjon, pas de l'emplacement.

| `FACONS` | Renforce | Affaiblit | Sert à |
| --- | --- | --- | --- |
| `equilibree` | rien | rien | défaut |
| `tranchante` | elem +0,25 | vie -0,25 | celui qui frappe |
| `massive` | vie +0,25 | elem -0,25 | celui qui encaisse |
| `gardienne` | res +0,15 | elem -0,25 | résistance indispensable |
| `precise` | precision et critique +0,35 | vie -0,25 | précision ou critique indispensable |
| `fureteuse` | butin +0,6 | vie -0,25 | donjon déjà maîtrisé |

- `lignes(set, slot)` ne change pas : une façon ne crée ni ne supprime de ligne. Elle n'est proposée que si la pièce a une ligne renforcée et une ligne affaiblie dont le poids couvre la perte. Si seule l'équilibrée reste, le choix est masqué.
- Même coût et même durée. La façon est définitive ; retremper, renforcer, sublimer et éveiller la conservent. Le bonus de panoplie et le prix de revente l'ignorent.
- À la boutique, une fois les façons débloquées, un arc ou un bâton a 50 % de chance d'arriver avec une façon possible autre qu'équilibrée, visible avant l'achat.

**Types d'arme** (`ARMES_TYPES[k].p`, ajouté au poids de l'arme) : uniquement des bonus, donc aucune arme existante ne perd de valeur. La référence de `calibrer.js` n'a pas de type : aucune classe n'est obligatoire.

| Épée | Marteau | Lance | Hache | Dague | Masse | Arc | Bâton |
| --- | --- | --- | --- | --- | --- | --- | --- |
| elem 0,1 ; critique 0,5 | vie 0,5 | vie 0,25 ; precision 0,5 | elem 0,3 | elem 0,1 ; critique 0,25 ; precision 0,25 | vie 0,3 ; elem 0,1 | elem 0,2 ; precision 0,4 | elem 0,2 ; critique 0,2 |

Poids final = emplacement + type + façon, dans `budget`, qui reçoit désormais la pièce.

### B. Commandes de la guilde

Trois commandes, renouvelées toutes les 4 heures comme la boutique (`fin = t + 4 h`). Une commande livrée laisse sa place vide jusqu'au renouvellement. Le joueur peut en **garder une** : elle survit au renouvellement jusqu'à sa livraison.

- **Pièce** : tirée parmi les couples panoplie et emplacement `forgeable`, d'une heure de forge au plus, dont le rang est à 3 ou moins du meilleur de cette liste. Pas deux fois la même pièce. Pour une arme, un type que la forge sait faire : jamais d'arc ni de bâton, donc pas d'achat suivi d'une livraison.
- **Une contrainte** au hasard : qualité minimale (la plus haute, de correcte à superbe, que la forge atteint au moins 35 fois sur 100), façon imposée (parmi les possibles), ou renforcement de +1 à +3 sans dépasser `plusMax()`.
- **Une récompense** au hasard, affichée d'avance :
  - or : le plus petit de 80 % du prix en boutique des ingrédients et de 20 minutes d'or du donjon de la panoplie (`or × 20 min / dur`, donjon 0 pour l'apprenti) ;
  - essence : 3 × (1 + rang) ;
  - métal : 1,5 fois celui de la pièce, arrondi au-dessus ;
  - gemmes : 1 + rang / 3, et rang / 5 poudres (arrondis en dessous).
- **Livrer** détruit la pièce. Une pièce du stock convient si elle est disponible (voir F). Aucune pénalité si on ne livre pas.
- Test : pour toute pièce, la récompense revendue vaut moins que ses ingrédients achetés.

**Heure active** : les commandes suffisent. Viser une qualité à 35 % demande environ trois essais, soit trois à dix forges par série. Pas d'autre système.

### C. Poinçons et fin

- Vaincre un donjon en **menace 4** pose son poinçon, une seule fois. Chaque poinçon donne **+2 en maîtrise** et **+1 % aux lignes de toutes les pièces**, anciennes et futures (dans `valeurLigne`). Rien n'est remis à zéro.
- Les anciennes parties partent de zéro : la sauvegarde sait que la menace 4 est ouverte, pas qu'elle a été vaincue.
- **Victoire** : à la première victoire à la citadelle, une fenêtre s'ouvre une fois, après le rapport d'absence s'il y en a un. Elle montre la fin du récit et le bilan : jours écoulés (ligne masquée si le début est inconnu), victoires, monstres tués (somme du codex), pièces passées par la forge (`nid - 1`), chefs-d'œuvre forgés, commandes livrées, équipe. Puis : « Il te reste N poinçons à poser », avec un bouton vers le donjon le plus bas sans poinçon. On la rouvre depuis Guilde. Une partie déjà finie la voit à sa première ouverture.
- Ensuite, le conseil du haut vise ce même donjon. Au seizième poinçon : titre « Maître de la guilde » dans Guilde et ligne au journal.

### D. Équiper vite

- Deux buts, retenus dans la partie. **Force** : la règle actuelle. **Butin** : le butin par heure, noté `(0,2 + 0,8 × chance) × (1 + butin / 100) / (durée / durée de base)`. Si la meilleure tenue de force donne moins de 50 % de réussite, on la garde et on le dit.
- **Secret du codex** : `force(..., connu)` remplace par 1 tout facteur que le codex cache (faiblesse des monstres avant 100, faiblesse du boss et résistance avant 250). `noteTenue` et tout affichage utilisent `connu` ; seul `partir` calcule la vraie valeur. Tant qu'il manque un palier, l'écran dit « Force estimée », « Réussite estimée » et « Le codex ne sait pas encore tout de ce donjon ». L'expédition garde `vue`, la réussite estimée au départ, et n'affiche qu'elle. La durée réelle d'une expédition partie peut donner un indice : c'est accepté.
- **Point faible** : `pointFaible(h, d, m)` essaie dans chaque emplacement les pièces forgeables (équilibrées, +0, jets de 0,5) et, pour un arc ou un bâton, ceux de la boutique que le joueur peut payer. Il renvoie le meilleur gain de note au-dessus de 2 %. L'écran dit « Point faible : heaume. Heaume de gelée, +6 % », avec un bouton qui présélectionne le plan ou ouvre la boutique. Sinon : « Rien de mieux à forger pour l'instant ».

### E. File et forge lente

- **Établi** (amélioration de la forge, 4 niveaux) : file de 6, puis +3 par niveau, jusqu'à 18. Il ne compte pas dans `niveauxDe('forge')`, sinon il gonflerait encore les butins rares.
- La file seule ne couvre pas une nuit : 18 pièces de mithril prennent environ une heure. Le premier niveau ouvre donc la **forge lente**, au choix pour chaque pièce : durée × 8, maîtrise +40 pour cette pièce. Rapide quand on joue, lente avant de partir.
- On peut retirer une pièce de la file, même commencée : les matériaux sont rendus en entier, le temps passé est perdu.

### F. Une pièce, une équipe

- Au départ, l'expédition note les pièces portées (`pieces`). Un changement compte au prochain départ, y compris entre deux voyages enchaînés. **Une pièce retirée ne redevient disponible qu'à la fin du voyage en cours**, donc 12 h au plus, jamais pour toute la durée de l'enchaînement.
- Jusque-là, elle ne peut être ni vendue, ni fondue, ni livrée, ni portée par une autre équipe. Un membre de la même équipe peut la reprendre. Une pièce mise après le départ puis retirée est libre aussitôt.
- Renforcer, retremper, sublimer ou éveiller une pièce en route reste permis et compte au prochain départ.
- `libres()` applique la règle ; la vente, la fonte (à déplacer de `ui.js` vers `core.js`), la livraison et « Équiper » passent par elle.

### G. Butins rares, panoplies, classes, prix

- **Sublimer** coûte `[1, 1, 2, 4][qualité actuelle] × (1 + rang / 6, arrondi en dessous)` éclats. **Éveiller** coûte 1 cœur jusqu'au rang 13, puis 2, 3 et 4. Les taux et leur hausse ne changent pas ; les pièces déjà améliorées et les réserves sont gardées.
- **Bonus de panoplie** cumulé, à la place de 0,5 par pièce :

| Pièces portées | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- |
| Grande | 0,7 | 1,3 | 1,7 | 2 |
| Petite | 0,7 | 1,4 | 2,1 | |

  Personne ne perd rien. Trois pièces d'une grande et deux d'une autre valent cinq pièces, et la cinquième pièce (+0,3) rivalise avec la troisième d'une petite (+0,7).
- **Archer** : +10 en précision, puis +1 % de critique par tranche de 12 en précision. **Œil vif** : +8 en précision et +3 % de critique. **Âme de héros** reste tel quel : 6 % de chance au mieux et six fois le prix, c'est le gros lot.
- **Arcs et bâtons**, rangs 12 à 16 : 50 000, 55 000, 65 000, 90 000, 120 000 or, soit environ 26 h de l'or du donjon. L'ancienne table devient `VALEUR_ARME` et sert toujours à la revente.

### H. Début de partie

Marge de la cave dans `calibrer.js` : 0,62 devient 0,75. Visé : environ 65 % de réussite sans rien, au moins 95 % avec le premier marteau. Un échec coûte 30 secondes et rapporte quand même : personne n'est bloqué. Tant que `S.ouvert` vaut 1, une pièce équipée à la sortie de l'enclume note au journal « Réussite à la cave : 65 % → 100 % ».

### I. Récit

**Pourquoi descendre** : le feu de la forge baisse depuis qu'un escalier s'est ouvert sous la cave. Toutes les panoplies trouvées en bas portent le même poinçon, celui du premier forgeron de la guilde. Il est devenu le Seigneur du néant et aspire la chaleur pour sa propre forge. Poser ses poinçons, c'est remplacer sa marque par la sienne.

`RECITS[d] = { decouverte, victoire }`, 32 lignes de 140 caractères au plus. Elles vont au journal (la première découverte dès le début), dans le rapport d'absence (`R.recits`) et restent lisibles au codex, selon `ouvert` et `victoires` : rien à enregistrer.

| Donjon | Intention | Donjon | Intention |
| --- | --- | --- | --- |
| Rats | l'escalier sous la cave | Golems | ils extraient du métal pour quelqu'un |
| Gobelins | ils revendent des pièces poinçonnées | Vampire | il a connu le premier forgeron |
| Crypte | les anciens de la guilde y reposent | Volcan | une forge rallumée, la même marque |
| Égouts | la chaleur descend avec l'eau | Sables | le Pharaon a payé son armure de son royaume |
| Loups | ils fuient ce qui monte | Dragon | son feu a été volé |
| Soie | les fils mènent plus bas | Abysses | l'Observateur t'attendait |
| Orcs | une armée équipée par un maître | Citadelle | l'ancien maître, son enclume, ton marteau |
| Spectres, tritons | la Dame blanche le pleure ; la Reine garde sa promesse | | |

Noms propres à trouver : Roi des rats (comique), Seigneur de guerre, Dame blanche, Titan, Comte, Seigneur du néant (un nom d'artisan, simple). Champ `nomBoss`, montré au codex et dans les récits ; `boss` ne change pas, car les phrases s'accordent avec lui.

## 3. Sauvegarde (`S.v` = 5)

| Champ | Forme | Depuis la version 4 |
| --- | --- | --- |
| objet, file, arme de boutique : `facon` | clé de `FACONS`, absente si équilibrée | rien |
| file : `lent` | 1 ou absent | rien |
| `S.exp[].pieces`, `.vue` | numéros des pièces ; réussite affichée | pièces portées par l'équipe ; `chance` |
| `S.commandes` | `{ fin, liste: [{ set, slot, type?, but: 'qualite' \| 'facon' \| 'plus', val, gain: { ressource: n }, garde? }] }` | `{ fin: 0, liste: [] }` |
| `S.poincons` | 16 fois 0 ou 1 | zéros |
| `S.bilan` | `{ debut, chefs, livrees, fin, vu }` | `debut` 0 (inconnu), `chefs` comptés au stock, `fin` = `s.t` si la citadelle est vaincue, sinon 0 ; `livrees` et `vu` 0 |
| `S.but` | `'force'` ou `'butin'` | `'force'` |

`lirePartie` accepte la version 5. `reparer` retire une façon inconnue et une commande invalide, et remet `pieces` à `[]` si elle manque. Une horloge reculée décale aussi `commandes.fin`.

## 4. Chiffres à régler par l'équilibreur

- Aucune façon choisie plus de 60 % du temps par la meilleure tenue, sur les 16 donjons et 8 classes. Écart entre types d'arme : 5 % de force au plus.
- Meilleures tenues : au moins 30 % avec moins de cinq pièces d'une même grande panoplie.
- Commandes : au plus 25 % de l'or gagné. Éclats : 8 à 12 pièces menées au chef-d'œuvre par partie, sur 21 portées.
- Établi : 3 000 or et 60 acier ; 20 000 et 60 mithril ; 90 000 et 250 mithril ; 250 000 et 120 adamant.
- **Risque** : la menace 4 multiplie la difficulté par 8,35. D'après une estimation à la main, la citadelle en menace 4 est hors de portée d'une équipe au maximum. Viser 50 à 70 % de réussite avec 12 poinçons et la panoplie du néant au maximum ; premier levier, le +1 % par poinçon.

## 5. Par métier

- **Gameplay** : tout `core.js` et les données ci-dessus, `migrer()` et `reparer()`. `FILE_MAX`, `BONUS_SET`, `COUT_SUBLIME` et `COUT_EVEIL` deviennent `fileMax()`, `bonusPieces(set, n)`, `coutSublime(o)` et `coutEveil(o)`. Adapter les tests qui les utilisent et ceux qui attendent `v === 4`.
- **Équilibreur** : `calibrer.js ecrire`, puis la section 4. `simuler.js` doit choisir des façons, livrer des commandes et respecter les pièces en route.
- **Interface** :
  - Forge : choix de façon avec les fourchettes avant et après, « Rapide / Lente », file avec « Retirer », commandes (contrainte, récompense, temps restant, « Voir le plan », « Garder », « Livrer » qui liste les pièces valables, la moins chère d'abord).
  - Stock : façon de chaque pièce, « En route, revient dans 2 h 10 ». Boutique : façon.
  - Donjons et Aventuriers : but d'Équiper vite, force estimée, point faible, bonus de panoplie par palier.
  - Codex : récits, nom du boss, poinçon. Guilde : les 16 poinçons et leur bonus total, le bilan.
  - `livrer` et `annuler` rejoignent `UNE_FOIS`.
- **Artiste** : icône de poinçon (posé, vide), icône par façon, ancien maître pour l'écran de victoire.
- **Scénariste** : 32 récits, noms propres, écran de victoire, conseils de déblocage.
- **Testeur** : migration des versions 2, 3 et 4, acheter puis livrer, pièce retirée pendant un enchaînement, codex inconnu, victoire pendant une absence.

## 6. Hors sujet

- Refaçonner une pièce : le choix à l'enclume perdrait son poids.
- Malus par type d'arme : les armes existantes y perdraient.
- Baisse des taux rares : ils sont décidés par le propriétaire.
- Remise à zéro contre bonus : les poinçons donnent un but sans rien effacer.
- Verrouiller l'équipement des héros en route : le joueur resterait coincé jusqu'à 12 h.

## 7. À trancher

Rien ne contredit `CLAUDE.md`. Un ajout à signaler au propriétaire : la **forge lente**, nécessaire pour couvrir une nuit. Recommandation : la garder.
