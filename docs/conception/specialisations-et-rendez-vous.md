# Voies et rendez-vous

## 1. Intention

- **Voies** : « Quel forgeron suis-je ? » Quatre choix exclusifs, deux pour la forge et deux pour la guilde. Ils changent ce qu'on forge, qui on envoie et quand on revient.
- **Écho de la semaine** : « Avec quoi je bats celui-là ? » Un combat composé autrement, qui fait ressortir le stock ou forger une pièce exprès.
- **Visiteurs** : une petite décision de forge, environ une par jour, qui attend le joueur aussi longtemps qu'il faut.

Rien n'est perdu à l'absence : ni série de connexions, ni notification, ni visiteur qui s'en va.

## 2. Voies

| Clé | S'ouvre quand | Option A | Option B |
| --- | --- | --- | --- |
| `atelier`, « Rythme de l'atelier » (forge) | `am('etabli') >= 2` | `fournee` **Fournée** : une pièce rapide identique à celle qui la précède dans la file prend 2 fois moins de temps | `couvert` **Feu couvert** : la forge lente prend 5 fois le temps au lieu de 8 |
| `reprise`, « Pièces ratées » (forge) | `am('foyer') >= 3` | `refonte` **Refonte** : fondre rend aussi la moitié des matériaux de la pièce | `trempe` **Trempe sûre** : retremper garde le meilleur des deux jets, mais coûte 2 fois plus d'essence |
| `equipes`, « Qui part » (guilde) | `am('cartes') >= 1` | `eclaireurs` **Éclaireurs** : +15 % de butin par place vide dans l'équipe | `compagnons` **Compagnons** : un aventurier qui a au moins 5 niveaux de moins que le meilleur de son équipe gagne 60 % d'expérience en plus |
| `carnet`, « Carnet de commandes » (guilde) | `am('comptoir') >= 5` et `commandesOuvertes()` | `fideles` **Clients fidèles** : 5 commandes toutes les 12 h, au lieu de 3 toutes les 4 h | `exigeants` **Clients exigeants** : 3 commandes toutes les 4 h, un cran de qualité plus haut, bien mieux payées |

**Pourquoi aucune option n'est toujours la meilleure**

| Choix | Penche vers A | Penche vers B |
| --- | --- | --- |
| `atelier` | On joue activement, on forge en nombre pour trier | On passe une fois par jour, on lance peu de pièces |
| `reprise` | Le matériau du donjon manque, on fond beaucoup | L'essence abonde, on soigne une pièce gardée longtemps |
| `equipes` | Peu d'aventuriers, ou des donjons faciles à piller | On forme une recrue ou une deuxième équipe |
| `carnet` | On passe une ou deux fois par jour | On passe souvent, avec une bonne maîtrise |

**Règles communes**

- Sans choix, tout reste exactement comme aujourd'hui. Rien n'oblige à choisir.
- Le premier choix est gratuit. En changer coûte `2 × DONJONS[S.ouvert - 1].or`. On passe d'une option à l'autre, on ne revient pas à « aucune » : l'écran le dit avant de confirmer.
- Le choix agit aussitôt, sauf sur ce qui est déjà fixé : temps d'une pièce en file, butin d'une équipe partie, commandes affichées et leur échéance.

**Cas limites**

- **Fournée** : « identique » veut dire même panoplie, emplacement, type et façon, aucune des deux lente. On compare avec la dernière pièce de la file au moment du lancement ; file vide, plein tarif. La pièce porte `serie: 1` et son `besoin` est divisé par 2. Dans `retirerFile(i)`, si la pièce qui prend la place `i` porte `serie` et n'a plus devant elle une pièce identique (ou si `i` vaut 0), elle perd `serie` et son `besoin` double. Une pièce simplement terminée ne retire rien à la suivante.
- **Feu couvert** : même maîtrise (+40). `tempsForge`, le texte de l'établi et le bouton lisent `lentDuree()`, 8 ou 5.
- **Refonte** : pour chaque matériau de `coutForge` hors métal, `floor(n / 2)`. Le tout passe par `gainFonte`, donc « Annuler » reprend le bon compte.
- **Trempe sûre** : un jet plus bas laisse la ligne telle quelle, l'essence est dépensée et `retrempes` monte. Message : « Pas mieux : la ligne reste à 42. »
- **Éclaireurs** : le bonus s'ajoute à `f.butin` dans `force`, pour une équipe de 1 ou 2 (+30 ou +15). Il suit les règles du butin, plans et or compris, et il est copié au départ dans `e.butin`.
- **Compagnons** : jugé au retour, sur les niveaux d'avant le gain. Se multiplie avec le terrain, le talent et `freinXp`.
- **Exigeants** : `but` vaut toujours `qualite`, `val` vaut `min(4, qualiteDemandee(set) + 1)`. La récompense est × 2, ou × 4 si un chef-d'œuvre est demandé. Avec les réglages actuels, `qualiteDemandee` ne dépasse jamais « fine » (il faudrait 35 % de superbes, la forge au maximum en sort 32 %) : on demande au plus une superbe, et le × 4 ne sert pas.
- **Changer de carnet** : les commandes affichées restent jusqu'à leur échéance, puis le tirage suivant prend la nouvelle règle. La commande gardée reste.

## 3. Aides d'enclume

Trois objets que donnent les échos et les visiteurs, comptés dans `S.aides`. À l'enclume, un seul sélecteur, « Aide : aucune », affiché quand on en possède. **Une aide par pièce**, cumulable avec la forge lente et la Fournée (les temps se multiplient).

| Clé | Nom | Effet |
| --- | --- | --- |
| `soufflet` | Coup de soufflet | Le temps de cette pièce est divisé par 2 |
| `main` | Main sûre | Maîtrise +40 pour cette pièce |
| `braise` | Braise claire | La qualité tirée monte d'un cran. Si le tirage donne déjà un chef-d'œuvre, la braise est rendue |

L'aide est retirée au lancement et notée `f.aide`. Retirer la pièce de la file la rend. Pas de limite de stock.

## 4. Écho de la semaine

Un écho est le souvenir d'un donjon déjà vaincu : ses monstres, son décor, ses éléments, mais une autre façon de combattre.

### La semaine

```
semaine(t) = Math.floor((t - 4 * 24 * HEURE) / (7 * 24 * HEURE))   // lundi 0 h UTC, 1 h ou 2 h en France
tourne(num, n, sel, ok) : bloc = Math.floor(num / n), i = num - bloc * n
  ordre = 0..n-1 mélangé (Fisher-Yates) avec suiteHasard(sel + 7919 * bloc)
  renvoie le premier ordre[(i + k) % n], pour k = 0..n-1, qui passe ok
```

- Règle de combat : `tourne(num, 8, 1, () => true)`, **la même pour tous**. Les huit règles passent en huit semaines.
- Donjon évoqué : `tourne(num, 16, 2, (d) => S.victoires[d])`. Après la citadelle, il est **le même pour tous**. Avant, un joueur qui n'a pas vaincu le donjon tiré reçoit le suivant de la liste : on ne dévoile ni monstre ni boss inconnu. Il est gardé dans `S.semaine.d` pour toute la semaine.
- **Déblocage** : `S.ouvert >= 7`.

| Cas | Règle, dans `garnirSemaine(t)`, à la fin de `avancer` |
| --- | --- |
| Pas débloqué | Ne fait rien |
| `S.semaine.d` vaut `null`, ou `semaine(t) > S.semaine.num` | Nouvelle semaine : `{ num, d, fait: 0 }` |
| `semaine(t) < S.semaine.num` (horloge reculée) | `num` et `d` recalculés, `fait` gardé. Personne ne reste bloqué |
| Absence de plusieurs semaines | Seule la semaine en cours compte, sans message sur les autres |
| Expédition à cheval | Elle garde son combat et paie sa récompense entière. Elle ne marque `fait` que si `e.echo.num === S.semaine.num` : la nouvelle semaine reste intacte |

Avancer son horloge donne des échos en avance, au tricheur seulement : rien n'est partagé entre joueurs.

### Le combat

- **Rang** : `P = S.victoires[15] ? 15 : S.ouvert - 2`, relu à chaque départ. La force demandée est `FORCE[P] × degré` ; les éléments, l'attaque et le codex sont ceux du donjon évoqué.
- **Trois degrés**, tous ouverts d'emblée :

| | Degré 1 | Degré 2 | Degré 3 |
| --- | --- | --- | --- |
| Avant la citadelle | 0,6 | 1 | 1,6 |
| Après la citadelle | 1,7 | 2,6 | 3,8, soit la menace 4 |

- **Durée** : `min(DONJONS[P].dur, 4 h)`, raccourcie comme d'habitude par la force.
- **Pas de statistique indispensable** : la règle de combat pose déjà la question. Tout est affiché avant le départ, seules les faiblesses suivent le codex.
- Un seul écho en route à la fois : `partir` renvoie `null` si le départ est refusé. Il occupe une expédition ordinaire et ne s'enchaîne pas. On ne relance pas un degré déjà réussi (`deg < S.semaine.fait` refusé, degrés de 0 à 2). Une défaite n'enlève rien, on réessaie quand on veut.

### Les huit règles (`ECHOS`)

| Nom | Phrase | Mécaniques |
| --- | --- | --- |
| Écorce et colère | Sa peau arrête les coups, sauf au critique. Au 10e tour, il enrage. | `garde` critique, force 0,24 ; `rage` dès 10, pas 0,08 |
| Brume et chasse | Brume 2 tours sur 4. Tous les 5 tours, il vise le plus fragile. | `garde` précision, force 0,3, cycle [2, 4] ; `fauche` fragile, tous les 5, force 1,4 |
| Miasmes | Son souffle ronge l'équipe, un peu plus à chaque tour. | `venin`, force 0,2, monte 0,03 |
| Ruée | Il appelle les siens deux fois. Prévois de quoi les balayer. | `renforts` à [0,7, 0,35], taille 0,15, aide 0,25 |
| Traque | Tous les 3 tours, il vise le plus fragile. | `fauche` fragile, tous les 3, force 1,4 |
| Grande vague | Tous les 4 tours, il frappe toute l'équipe. | `fauche` tous, tous les 4, force 2 |
| Faim de meute | Ses coups le soignent, et à mi-vie sa bande accourt. | `soif`, force 0,12 ; `renforts` à [0,5], taille 0,12, aide 0,2 |
| Fureur | Dès le 6e tour, il cogne toujours plus fort. Fais vite. | `rage` dès 6, pas 0,1 |

**Cibles de parade**, selon le rang : critique `25 + 4P`, précision `60 + 12P`, venin `35 + 2P` dans la résistance à l'attaque du donjon évoqué. Elles passent par `exige(st, cible, 0)`. `COMPENSE_ECHO`, un nombre par règle, est calculé par `calibrer.js` comme `COMPENSE`, avec l'équipe de référence du rang 10.

### La récompense

| Degré vaincu | Une fois par semaine |
| --- | --- |
| 1 | `6 × (1 + P)` essences |
| 2 | `2 × (1 + floor(P / 3))` gemmes brutes et `2 × floor(P / 5)` poudres runiques |
| 3 | 1 **Braise claire**, et +1 à `S.bilan.echos`, « Échos vaincus » dans l'écran Guilde |

- Vaincre un degré donne aussi les récompenses des degrés plus bas pas encore touchées : un seul voyage peut suffire pour la semaine. Dans le code : payer les degrés de `e.echo.de` à `e.echo.deg`, puis `fait = max(fait, deg + 1)`.
- Au retour, `P` est `e.echo.rang`, celui du départ.
- Au retour, l'équipe rapporte aussi l'or et l'expérience du donjon `P`, au prorata de la durée : `× min(1, 4 h / DONJONS[P].dur)`. Butin, comptoir, terrain et `freinXp(h, P, 0)` s'appliquent. En cas de défaite, mêmes parts qu'un donjon ordinaire (0,2 et 0,4 fois la part parcourue).
- Aucun matériau de donjon, plan, monstre au codex, victoire, menace, rencontre ou poinçon.
- **Pas obligatoire** : une pièce d'un cran meilleure par semaine, que la forge peut aussi sortir seule. Après la fin, elle aide à compléter une tenue de chefs-d'œuvre.

## 5. Visiteurs

- **Déblocage** : `S.ouvert >= 5`. Un seul visiteur à la fois.
- **Arrivée** : à la fin de `avancer`, après `garnirCommandes`, si aucun visiteur n'est là et que `t >= S.evt.prochain`. Tirage avec `hasard()` parmi ceux dont la condition est remplie, sauf le dernier venu (`S.evt.dernier`). Si aucun ne convient, on réessaie au prochain `avancer`.
- **Il attend sans limite.** Après la réponse, `prochain = S.t + 18 h + hasard() × 4 h`. Une longue absence donne donc un visiteur, jamais une pile, page ouverte ou fermée.
- Ses deux offres sont tirées et **enregistrées à son arrivée** : recharger la page ou progresser ne les change pas.
- « Laisser passer » est toujours possible, sans coût. Si on ne peut pas payer ou livrer, il reste là.
- Horloge reculée : `prochain` est décalé d'autant, comme les commandes.

`P` est le rang de la section 4. « Récente » : tirée de `piecesDemandees()`.

| Clé, nom | Texte | Offre A | Offre B | Condition |
| --- | --- | --- | --- | --- |
| `colporteur` Le colporteur | « Mon sac est trop lourd. Allège-moi. » | 8 matériaux du donjon `P`, à moitié prix de la boutique | `2 × (1 + floor(P / 3))` gemmes, à moitié prix | aucune |
| `apprentie` L'apprentie | « Je peux aider ? Je fais vite, ou je fais bien. » | 1 Coup de soufflet | 1 Main sûre | aucune |
| `collectionneur` La collectionneuse | « Il me faut cette pièce. J'ai tout mon temps. » | Livrer la pièce, 1re récompense | Livrer la pièce, 2e récompense | une commande peut être tirée |
| `filon` Le mineur | « Un filon ! Je ne peux porter qu'un sac. » | 8 du meilleur métal que le foyer travaille et que la boutique vend | `2 + floor(P / 3)` poudres runiques | aucune |
| `maitre` Le vieux maître | « Je te laisse mes restes, ou mon geste ? » | `8 × (1 + P)` essences | 1 Main sûre | aucune |
| `rouille` La pièce rouillée | « Trouvée en bas. Tu la sauves ou tu la fonds ? » | Payer la moitié de `coutForge` (arrondi au-dessus) et recevoir la pièce, qualité fine, jets déjà visibles | `3 × (1 + P)` essences | une pièce récente existe |

- **Collectionneuse** : `tirerCommande` limité au but `qualite`, puis deux récompenses différentes de `recompenses()`, × 1,2 (or arrondi en dessous, le reste au-dessus). C'est une commande sans délai où l'on choisit son paiement. La pièce livrée est détruite et compte dans `bilan.livrees`.
- **Pièce rouillée** : pour une arme, un type que la forge fait et qu'un aventurier porte ; si personne n'en porte, un autre emplacement. Sans façon, renforcement 0. Elle passe par `ranger`.

## 6. Sauvegarde (`S.v` = 8)

| Champ | Forme | À la conversion, et partie neuve | `reparer` |
| --- | --- | --- | --- |
| `S.voies` | `{ atelier, reprise, equipes, carnet }`, clé d'option ou `null` | quatre `null` | Option inconnue, ou choix pas encore ouvert : `null` |
| `S.aides` | `{ soufflet, main, braise }` | trois 0 | Entier positif, sinon 0 |
| `S.semaine` | `{ num, d, fait }` | `{ num: 0, d: null, fait: 0 }` | Mal formé, ou `d` jamais vaincu : valeur neuve ; `fait` de 0 à 3 |
| `S.evt` | `{ prochain, cle, choix, dernier }` | `{ prochain: 0, cle: null, choix: [], dernier: null }` | Clé inconnue ou offres mal formées : visiteur retiré, `prochain` gardé s'il est un nombre |
| `S.bilan.echos` | nombre | 0 | Déjà couvert par la boucle sur `bilan` |
| `file[].serie`, `file[].aide` | 1 ; clé d'aide | absents | Valeur inconnue : retirée |
| `exp[].echo` | `{ num, deg, de, rang, i }` : `de` = `fait` au départ, `i` = règle | absent | Mal formé : expédition retirée |

- Une offre s'écrit `{ cout: {}, gain: {}, aide?, piece?, livre? }`. `livre` a la forme d'une commande, sans `gain`. `reparer` la vérifie avec `cout`, `entiere` et `commande`, en acceptant `cout` et `gain` vides.
- `S.commandes.liste` est coupée à **5**, plus à `COMMANDES.nb`.
- L'étape 7 vers 8 n'ajoute que ces champs. Elle ne touche ni `exp`, ni `file`, ni `annonce` : une expédition en route garde son issue. `lirePartie` accepte la version 8.
- Voies, écho et visiteur dépendent de l'état de la partie : un joueur avancé les a dès l'ouverture. Pas de fenêtre d'annonce, le conseil du moment suffit.

## 7. Chiffres à viser

- **Durée** : la durée mesurée avec la limite de 2 heures (22 à 28 jours à 5 visites), **un jour et demi d'écart au plus**, pour chaque option seule, pour les combinaisons extrêmes (Fournée et Refonte, Feu couvert et Trempe sûre) et avec échos et visiteurs. Si c'est trop, baisser d'abord les visiteurs, puis Refonte, puis Fournée. Ne pas toucher à `REF`.
- **Sans choix, sans écho, sans visiteur** : `COURBE`, `FORCE`, `COMPENSE`, `seuils` et les réussites affichées restent identiques au chiffre près.
- **Visiteurs** : tous ensemble, 3 % au plus des ressources d'une journée. **Échos** : trois Braises claires environ avant la citadelle.
- **Écho** : une équipe qui vient de vaincre `P` réussit le degré 1 à 70 % ou plus, le degré 3 à 40 % au plus. Après la citadelle, le degré 3 vaut une menace 4 à 10 points près. L'élément de l'équipe fera varier ces chiffres : les mesurer en moyenne sur les donjons évoqués. Mesuré avec le stock du joueur simulé : 0,95 au degré 1 donnait 25 à 55 % aux rangs 7 et 9 à 13, d'où 0,6 (64 à 100 % ; sous 70 % aux rangs 12 et 13, à revoir par l'équilibreur).
- **Exigeants** : récompense revendue × chance d'atteindre la qualité, forge lente comprise, inférieure au prix des ingrédients.

## 8. Par métier

- **Gameplay**
  - `data.js` : `VOIES`, `AIDES`, `ECHOS`, `COMPENSE_ECHO`, `VISITEURS` et leurs réglages.
  - `core.js` : `voie(k)`, `voieOuverte(k)`, `coutVoie(k)`, `choisirVoie(k, cle)` ; `semaine`, `tourne`, `garnirSemaine` ; `garnirVisiteur(t)`, `repondre(i, id)` avec `i` = -1 pour laisser passer.
  - **Écho comme donjon virtuel** : `ECHO = DONJONS.length`, avec `m` = degré. Une fonction `lieu(d, m)` rend `{ d, D, F, k, meca, K, seuils, su }`, et `force`, `seuilsDe`, `paradesDe`, `diagnostic`, `mecaConnues` et `noteButin` la lisent au lieu de `DONJONS`, `FORCE`, `MECA` et `COMPENSE`. « Équiper vite », `comparer` et `pointFaible` marchent alors sans autre changement. `su` vaut toujours vrai pour un écho.
  - `partir(ECHO, deg, ...)` enregistre `e.d` = donjon évoqué, `e.m` = 0 et `e.echo` : décor et sprites suivent. `resoudre` traite `e.echo` à part, avant tout le reste. `causeDefaite` lit `ECHOS[e.echo.i]`. `S.sel` ne vaut jamais `ECHO`.
  - `avancer` : décaler `S.evt.prochain` avec les autres échéances. Mettre à jour `README.md`.
- **Équilibreur** : section 7 ; `calibrer.js` écrit `COMPENSE_ECHO` ; `simuler.js` accepte des voies imposées, joue l'écho et répond aux visiteurs, chacun désactivable. Le joueur simulé n'achète pas la salle des cartes : mesurer Éclaireurs et Compagnons à part, avec une deuxième équipe.
- **Interface**, sans nouvel onglet, à 320 px
  - Forge et Guilde : sous les améliorations, un bloc par voie, deux boutons l'un sous l'autre. Voie fermée : une ligne, « S'ouvre avec l'établi au niveau 3 » (niveau affiché, un de plus que `am`). Changer demande confirmation et montre le prix.
  - Forge : carte du visiteur en haut, deux offres et « Laisser passer » ; sélecteur d'aide près de Rapide et Lente.
  - Donjons : l'écho en tête de liste, « Écho : Le bois aux loups, encore 3 jours ». Sa fiche reprend celle d'un donjon, avec les degrés à la place de la menace, et cache butin, plans et enchaînement. Une fois le degré 3 vaincu : « Vaincu. Un autre écho arrive lundi. »
  - Conseils, dans l'ordre : « Un visiteur t'attend à la forge. », « Ta forge peut choisir une voie. » (ou « Ta guilde »), et, seulement après la citadelle ou si aucun écho n'a été vaincu, « Un écho gronde cette semaine. » Pastille sur Forge et Guilde pour une voie à choisir, sur Forge pour un visiteur, jamais pour l'écho.
  - Ajouter `voie`, `repondre` et le départ d'un écho à `UNE_FOIS`.
- **Artiste** : trois icônes d'aide, une d'écho. Les visiteurs réutilisent les sprites d'aventuriers, avec d'autres couleurs.
- **Scénariste** : relire les textes. 70 caractères au plus par phrase d'écho et par réplique de visiteur.
- **Testeur**, dans `test/regles.js`
  1. Sans voie : `force`, temps, fonte, retrempe et commandes identiques à la version 7.
  2. Fournée : trois identiques, retrait de la première puis de la deuxième, façon différente, pièce lente.
  3. Refonte : forger, fondre et reforger perd toujours des matériaux ; annuler une fonte après un changement de voie rend le bon compte.
  4. Trempe sûre ne baisse jamais une ligne. La Braise claire est rendue sur un chef-d'œuvre. Une aide revient quand on retire la pièce.
  5. `semaine` : dimanche 23 h 59 et lundi 0 h UTC ; huit règles en huit semaines ; même tirage après la citadelle ; numéro négatif accepté.
  6. Écho : à cheval sur deux semaines, horloge avancée puis reculée, degré 3 d'emblée (trois récompenses), degré déjà réussi refusé, un seul en route, aucun donjon inconnu montré.
  7. Un écho ne change ni codex, ni victoires, ni plans, ni menace, ni poinçons.
  8. Visiteurs : trente jours d'absence en donnent un seul ; un grand `avancer` ou mille petits, une seule arrivée ; offre impayable refusée sans rien prendre ; jamais deux fois de suite le même.
  9. Versions 2 à 7 converties en 8 sans réparation ; expédition de version 7 en route, même issue ; valeurs trafiquées dans chaque nouveau champ ; cinq commandes gardées à la relecture.
  10. À la main : onglet resté sur l'ancien jeu, qui doit inviter à recharger la page.

## 9. Hors sujet

- Arbre de spécialisations : quatre choix lisibles valent mieux que vingt pourcentages.
- Classement ou écho partagé en ligne : demande un serveur et une protection contre la triche.
- Monnaie et boutique hebdomadaires : un système de plus, qui rendrait l'écho obligatoire.
- Événements à durée limitée (« ce soir, double butin ») : ils punissent l'absent.
- Rattrapage des semaines manquées : il ferait sentir une dette.

## 10. Choix retenus

- **Braise claire** : gardée. Le tirage reste au hasard et la forge pèse toujours ; les éclats d'étoile montent déjà une pièce d'un cran.
- **Colporteur** à moitié prix : gardé. Un petit lot, encore plus cher que d'aller chercher le butin.
- **Écho sans matériaux** : gardé. Ce n'est pas un donjon de plus et il ne doit pas remplacer les autres.
- **Absence limitée à 2 heures** (demande de Jules, 23 décembre) : un écho dure 4 h au plus et se termine toujours, la forge finit sa file, les visiteurs attendent. Rien ici ne dépend d'une longue absence.
