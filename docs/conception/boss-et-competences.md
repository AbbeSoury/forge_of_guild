# Boss et compétences

## 1. Intention

Avant chaque départ, le joueur se demande : « Que fait ce boss, et qu'est-ce que je forge ou change contre lui ? » Les statistiques déjà en jeu (critique, précision, résistances, vitalité du plus fragile, second élément) deviennent des réponses. Les compétences donnent à chaque aventurier une façon de combattre qui oriente ce qu'on lui forge. Rien ne se joue pendant le combat.

## 2. Règles des boss

### Les six familles

`n` est le numéro du tour face au boss, à partir de 1. `d0 = COMBAT.degats / unite` est un coup moyen. Les mécaniques n'existent que dans la dernière salle.

| Famille | Effet exact | Réponses par l'équipement | Autres réponses |
| --- | --- | --- | --- |
| `garde` (carapace ou voile) | Aux tours actifs, les dégâts de l'aventurier `i` au boss sont × `1 - force × (1 - q)` | Critique (carapace) ou précision (voile) ; façon précise | Flèche perçante, Fracas, dégâts contre le boss |
| `venin` | À la fin du tour, chaque aventurier debout perd `force × d0 / taille de l'équipe au départ × (1 - q)` | Résistance à l'élément du venin ; façon gardienne ; vitalité | Purification, Barrière, finir vite |
| `renforts` | À un seuil de vie du boss, une bande arrive. L'équipe doit la battre avant de toucher le boss | Élément que craignent les monstres | Embrasement, Coup d'épaule |
| `rage` | Dès le tour `des`, coups × `1 + pas × (n - des + 1)`, 2,5 au plus | Élément que craint le boss ; vitalité, résistance à l'attaque | Compétences contre le boss |
| `fauche` | Tous les `tous` tours, un coup spécial remplace la riposte | Vitalité du plus fragile ; façon massive ; résistance à l'attaque | Muraille, Ombre |
| `soif` | Le boss se soigne de `force × (vie perdue par la cible / vie de départ de la cible)`, en part de sa vie totale | Vitalité et résistance de celui qui encaisse | Rempart, dégâts contre le boss |

**Parade `q`**, de 0 à 1, par aventurier et par mécanique : `min(1, statistique / cible)`, plus les bonus de compétence, 1 au plus. La cible monte avec la menace et garde les plafonds de `seuilsDe`. Sans cible (`renforts`, `rage`, `fauche`, `soif`), `q` ne vient que des compétences, 0 sinon.

**Précisions**

- `garde` : active à tous les tours, ou selon `cycle: [a, b]` (active si `(n - 1) % b < a`), ou `jusqua: x` (active si `n <= x`). Sans effet sur les renforts.
- `renforts` : quand la vie du boss passe un seuil, même si le coup l'aurait achevé, elle s'arrête à ce seuil et le surplus est perdu. La bande a `taille × PART_BOSS` de vie. L'équipe la frappe avec ses dégâts **contre les monstres** (`x[0]`). Tant qu'elle est là, les coups sont × `1 + aide`. Le surplus sur la bande est perdu. Chaque seuil ne sert qu'une fois.
- `fauche` : `qui: 'fragile'` frappe l'aventurier debout qui a le moins de vie, de `force` coups moyens. `qui: 'tous'` retire à chaque aventurier debout `force / taille au départ` coup moyen. Les deux sont × `1 - q` de la cible. À vie égale, le premier de l'équipe est visé.
- `venin` : `monte` ajoute à la force à chaque tour (`force + monte × (n - 1)`). `sous: 0.5` ne l'active que sous la moitié de la vie du boss.
- `soif` : sur la riposte et la fauche `fragile`, jamais pendant les renforts. La vie du boss ne remonte pas au-dessus de 1 et ne rouvre aucun seuil.
- La rage et l'aide des renforts multiplient la riposte et la fauche, pas le venin. Elles se multiplient entre elles.

**Ordre d'un tour** : 1. l'équipe frappe ; 2. seuil de renforts ; 3. riposte ou fauche ; 4. soif ; 5. Contre ; 6. venin ; 7. Dernier debout, puis Relève. Si le boss est à zéro, le tour s'arrête après l'étape 3 avec la règle actuelle : seule la part de coup déjà portée compte, et elle ne fait tomber personne. S'il tombe sur un Contre, les étapes 6 et 7 n'ont pas lieu.

### Compensation

Une mécanique ne doit pas rendre le jeu plus dur en moyenne. Chaque donjon a un nombre `COMPENSE[d]`, 1 au moins, calculé par `calibrer.js`. Dans la salle du boss, les dégâts de l'équipe sont multipliés par `K`, la riposte, la fauche et le venin sont divisés par `K`.

Calcul : prendre l'équipe de référence, régler sa force pour qu'elle gagne 50 % des combats sans mécanique, puis chercher `K` pour qu'elle en gagne encore 50 % avec la mécanique et sa vraie parade. `FORCE`, `COURBE` et les quatre premières salles gardent leur définition actuelle.

### Les 16 boss

Valeurs réglées par la mesure (`js/data.js` fait foi). « Réussir » se lit : ce que le joueur doit se demander.

| Donjon | Nom de la mécanique | Réglage | La question posée |
| --- | --- | --- | --- |
| 0 Rats | Toute la famille | `renforts` à 50 %, taille 0,07, aide 0 | Aucune : le feu règle tout |
| 1 Gobelins | Colère | `rage` dès 8, pas 0,10 | Ai-je une vraie arme ? |
| 2 Crypte | Le maillon faible | `fauche` fragile tous les 4, force 1,5 | Qui est le plus fragile ? |
| 3 Égouts | Acide | `venin` eau, force 0,3, cible 45 | Plus de résistance eau que le minimum ? |
| 4 Loups | Appel de la meute | `renforts` à 70 et 35 %, taille 0,15, aide 0,25 | Feu pour la meute, terre pour la mère : quel mélange ? |
| 5 Soie | Venin lent | `venin` eau, force 0,13, monte 0,045, cible 35 | Résister, ou finir avant qu'il monte ? |
| 6 Orcs | Armure neuve | `garde` critique, force 0,26, cible 30 | Critique ou dégâts bruts ? |
| 7 Spectres | Voile | `garde` précision, force 0,42, cycle [2, 4], cible 170 | Qui sait toucher ce qu'on voit mal ? |
| 8 Tritons | Raz-de-marée | `fauche` tous, tous les 4, force 2 | Tout le monde tient-il, pas seulement le premier ? |
| 9 Golems | Bloc de pierre | `garde` critique, force 0,48, jusqu'à 6, cible 75 ; `fauche` fragile tous les 5, force 1,5 | Percer tôt, ou tenir jusqu'à la fissure ? |
| 10 Vampire | Soif de sang | `soif` force 0,15 | Qui prend les coups, et est-il solide ? |
| 11 Volcan | Tout brûle | `venin` feu, force 0,42, sous 0,5, cible 70 | Résister au feu, ou finir vite la seconde moitié ? |
| 12 Sables | Garde du tombeau | `renforts` à 60 %, taille 0,20, aide 0,20 ; `fauche` fragile tous les 4, force 1,3 | Battre la garde sans perdre le plus fragile ? |
| 13 Dragon | Souffle et fureur | `fauche` tous, tous les 5, force 2 ; `rage` dès 10, pas 0,08 | Encaisser pour durer, ou frapper pour abréger ? |
| 14 Abysses | Il voit tout | `garde` précision, force 0,22, cible 240 ; `fauche` fragile tous les 3, force 1,4 | Précision, sans sacrifier la vie du plus fragile ? |
| 15 Citadelle | Forge affamée | `garde` critique, force 0,24, cycle [3, 5], cible 90 ; `soif` force 0,12 | Percer l'armure et nourrir le moins possible Ferrand ? |

## 3. Ce que le joueur voit

- **Avant la première rencontre** : « Le boss cache son jeu. Atteins-le pour le découvrir. » La réussite affichée ignore la mécanique et `K` : elle vaut celle d'un boss ordinaire, avec la mention « estimée ».
- **Rencontré** (une équipe est rentrée après avoir atteint la dernière salle, victoire ou défaite) : nom, icône, une phrase et une barre de parade moyenne. Les parades par aventurier sont sous un pli. Les rats sont connus dès le départ.
- La faiblesse du boss reste cachée jusqu'à 250 monstres tués. Rencontre et faiblesse sont deux secrets séparés.
- `estimer`, `noteTenue`, `pointFaible`, `comparer` et « Équiper vite » n'utilisent une mécanique que si elle est rencontrée.
- « Réussite estimée » reste affiché tant qu'il manque un palier du codex ou la rencontre.

**Pourquoi on a perdu.** `combattre` additionne, face au boss, l'effet de chaque mécanique :

- `venin`, `fauche`, `rage` : vie perdue à cause d'elle, divisée par toute la vie perdue face au boss. Pour la rage, seulement ce qui dépasse le coup normal. Pour la fauche, tout le coup spécial, hors part de rage.
- `garde`, `soif`, `renforts` : dégâts retenus, soignés ou envoyés sur la bande, divisés par tous les dégâts que l'équipe aurait portés.

La plus forte, si elle atteint 0,15, est nommée au journal et dans « Dernier retour » : « Vaincue face à la Gelée mère. L'acide a fait 38 % des dégâts. Ce qui aide : résistance eau. » Sinon, la phrase actuelle. Une défaite avant le boss garde aussi la phrase actuelle.

| Famille | « Ce qui aide » |
| --- | --- |
| Garde | critique, ou précision |
| Venin | résistance à son élément |
| Renforts | l'élément que craignent les monstres (nommé seulement si le codex le sait) |
| Rage | des dégâts contre le boss |
| Fauche | de la vitalité pour le plus fragile, ou pour toute l'équipe |
| Soif | de la vitalité pour celui qui encaisse |

## 4. Compétences

- Trois choix : **niveaux 10, 30 et 45**. Deux options par classe aux deux premiers, trois options communes au dernier.
- Le premier choix est gratuit et se fait quand on veut. Un aventurier ou une recrue déjà au niveau choisit aussitôt. Sans choix, aucun effet et aucun blocage.
- **Changer est payant** : `coutReset(h) / 3`, arrondi, par compétence. Gratuit, le bon choix serait de tout changer avant chaque départ. « Tout redistribuer » ne touche pas aux compétences.
- On peut choisir ou changer en route : cela compte au prochain départ, comme l'équipement.
- « Équiper vite » ne change jamais une compétence. La carte d'une option montre la réussite avant et après pour le donjon visé, calculée par `estimer`.
- Les bonus d'équipe s'additionnent entre aventuriers et comptent pour celui qui les donne. Ils restent acquis s'il tombe, sauf Soin et Relève, qui demandent qu'il soit debout.

| Classe | Niveau 10 | Niveau 30 |
| --- | --- | --- |
| Guerrier | **Rempart** : +7 % de vitalité, `attire` 2 | **Dernier debout** : `tient` 0,05 |
| | **Coup d'épaule** : +12 % de dégâts contre les monstres | **Poids du marteau** : 3 % de sa vitalité s'ajoutent à ses quatre éléments |
| Archer | **Tir préparé** : `debut` 1,18 | **Œil du faucon** : +1 % de dégâts par tranche de 12 en précision, 12 % au plus |
| | **Flèche perçante** : +7 de critique, parade de garde +0,20 pour lui | **Dernière flèche** : `acheve` 1,4 |
| Lancier | **Allonge** : +12 % de dégâts contre le boss | **Muraille** : parade de fauche +0,20 pour l'équipe, +4 % de vitalité pour lui |
| | **Garde haute** : +1 à toutes les résistances de l'équipe | **Contre** : `contre` 0,22 |
| Duelliste | **Duel** : +14 % de dégâts contre le boss | **Lame parfaite** : chaque point de critique au-dessus de 20 compte pour 1,4 |
| | **Entrée fracassante** : `debut` 1,2 | **Coup de grâce** : `acheve` 1,3 |
| Mage | **Embrasement** : +12 % de dégâts contre les monstres | **Barrière** : parade de venin +0,20 et +2 % de vitalité pour l'équipe |
| | **Concentration** : +7 % à son plus haut élément, -10 % aux trois autres | **Surcharge** : `debut` 1,16 |
| Voleur | **Poches pleines** : +20 de butin | **Ombre** : +6 % de vitalité, `attire` 0,7, jamais visé par une fauche `fragile` s'il reste un autre aventurier debout |
| | **Lame vicieuse** : +14 % de dégâts contre le boss | **Coup bas** : `acheve` 1,28 |
| Prêtre | **Soin** : `soin` 0,005 | **Purification** : parade de venin +0,20 et +4 % de vitalité pour l'équipe |
| | **Bénédiction** : +2 % de dégâts pour l'équipe | **Relève** : `releve` 0,03 |
| Berserker | **Sang bouillant** : `sang` 1,11 | **Fracas** : +6 de critique, parade de garde +0,25 pour lui |
| | **Peau dure** : +6 % de vitalité | **Carnage** : `acheve` 1,3 |

**Niveau 45, pour toutes les classes** (dans `statsHeros`, la forge au centre) :

- **Fidèle** : le bonus d'une grande panoplie portée à 5 pièces est × 1,13.
- **Dépareillé** : +1,5 % aux quatre éléments et à la vitalité par panoplie portée à 2 pièces ou plus, trois panoplies au plus.
- **Arme de maître** : les lignes de l'arme sont × 1,14.

**Effets joués pendant le combat**, dans les cinq salles :

| Clé | Règle |
| --- | --- |
| `attire` x | Son poids quand on choisit la cible d'une riposte est × x |
| `debut` x | Ses dégâts sont × x aux deux premiers tours de chaque salle |
| `acheve` x | Ses dégâts sont × x quand les monstres de la salle, ou le boss, ont moins de 30 % de vie au début du tour. Sans effet sur les renforts |
| `sang` x | Ses dégâts sont × x quand il a moins de la moitié de sa vie de départ |
| `contre` x | Touché par une riposte ou une fauche `fragile` et encore debout, il inflige aussitôt x fois ses dégâts moyens, sans tirage. La garde et `K` s'appliquent ; les bonus `debut`, `acheve` et `sang`, non. Si des renforts sont là, il frappe la bande avec `x[0]`. Un seuil de renforts arrête aussi ce coup |
| `tient` x | Une fois par expédition, s'il est à zéro à l'étape 7, il revient à x de sa vie de départ |
| `soin` x | Après chacune des quatre premières salles, les aventuriers debout regagnent x de leur vie de départ, sans la dépasser |
| `releve` x | Une fois par expédition, si le prêtre est debout à l'étape 7, le premier autre aventurier tombé pendant ce tour, dans l'ordre de l'équipe, revient à x de sa vie de départ. La défaite se juge après cette étape. Deux prêtres : une relève chacun |

Tout le reste est appliqué avant le combat, dans les statistiques, les dégâts, la vie ou les parades. Ordre dans `statsHeros` : talent, classe, compétences 10 puis 30, Dépareillé, puis arrondis et plafonds. Fidèle et Arme de maître s'appliquent au calcul des panoplies et des lignes. À égalité, Concentration choisit l'élément favori, sinon l'ordre de `ELEMENTS`.

## 5. Faiblesses

| Donjon | Monstres craignent | Résistent | Boss, avant | **Boss, après** | De quoi répondre en arrivant |
| --- | --- | --- | --- | --- | --- |
| 0 Rats | feu | rien | feu | **feu** | apprenti |
| 1 Gobelins | terre | rien | feu | **terre** | rongeur |
| 2 Crypte | terre | eau | terre | **terre** | gobelin, rongeur |
| 3 Égouts | feu | terre | feu | **agilité** | chapardeur (petite) avec quatre pièces de l'ossuaire |
| 4 Loups | feu | eau | terre | **terre** | gobelin, fossoyeur (petite) |
| 5 Soie | eau | terre | feu | **feu** | gelée, trappeur (petite) |
| 6 Orcs | agilité | feu | eau | **eau** | meute, œil noir (petite) |
| 7 Spectres | agilité | terre | feu | **eau** | meute, œil noir (petite) |
| 8 Tritons | feu | eau | agilité | **agilité** | horde, soie |
| 9 Golems | eau | agilité | feu | **feu** | spectres, corail (petite) |
| 10 Vampire | eau | agilité | feu | **feu** | spectres, corail (petite) |
| 11 Volcan | eau | feu | terre | **agilité** | horde |
| 12 Sables | agilité | terre | feu | **eau** | nuit, titan |
| 13 Dragon | agilité | feu | eau | **eau** | nuit, scarabée (petite) |
| 14 Abysses | terre | agilité | feu | **terre** | dragon, hurlement (petite) |
| 15 Citadelle | terre | feu | eau | **agilité** | dragon, sables, étoiles (petite) |

**Compte vérifié** : feu 0, 5, 9, 10 ; terre 1, 2, 4, 14 ; eau 6, 7, 12, 13 ; agilité 3, 8, 11, 15. Quatre chacun, et aucun boss ne craint ce que ses monstres résistent. Sept changent : 1, 3, 7, 11, 12, 14, 15. Le boss craint la même chose que ses monstres dans quatre donjons (0, 1, 2, 14).

**`faible` et `resiste` ne bougent pas.** `faible` est déjà à quatre par élément (feu 0, 3, 4, 8 ; terre 1, 2, 14, 15 ; eau 5, 9, 10, 11 ; agilité 6, 7, 12, 13) et suit l'élément de la grande panoplie du même rang.

Points faibles assumés : aux égouts et au volcan, l'agilité disponible est modeste. Elle sert surtout à un aventurier dont c'est l'élément favori ; les autres gardent l'élément des monstres sans être bloqués.

## 6. Données du combat et réussite

`combattre(eq, graine, plus)` : `eq` garde ses triplets. `plus`, facultatif, est enregistré dans `e.combat.plus` :

```
{ k: 1.08,                                  // COMPENSE[d]
  meca: [{ t: 'venin', force: 0.4 }],       // réglages copiés au départ, sans la cible ni la statistique
  q: [[0.6], [0.2], [0.4]],                 // par aventurier, une parade par mécanique
  comp: [{ attire: 2 }, {}, { soin: 0.02 }] } // par aventurier, les clés du tableau ci-dessus, et ombre: 1 pour Ombre
```

- **Sans `plus`, le calcul et l'ordre des tirages sont exactement ceux d'aujourd'hui.** C'est ce qui garde l'issue des expéditions déjà parties.
- Les réglages sont copiés : un futur équilibrage ne changera pas un combat en cours. `combattre` ne lit jamais `DONJONS`.
- Aucun effet ne tire de nombre en plus. La fauche `fragile` utilise la variation du coup qu'elle remplace ; la fauche `tous` applique le même tirage à chacun.
- Les seuils des `renforts` s'appellent `a` (`a: [0.7, 0.35]`). Un boss a au plus une mécanique de chaque famille.
- Avec `plus`, une salle qui dure 2 000 tours est perdue : cela n'arrive que dans une partie trafiquée.
- Chaque tour ajoute si besoin `r` (vie de la bande, de 1 à 0) et `s` (familles actives), pour l'écran.

**Réussite affichée** (retenu) : part de victoires sur 400 combats à graines fixes, avec le même `eq` que `partir`, seuils manqués compris. En cache selon `eq` et `plus`. À 400 combats, l'erreur type est de 2,5 points au pire. L'expédition garde ce nombre dans `vue`.

**Note rapide** pour `chercherTenue` et `pointFaible` : la force actuelle, corrigée sans simulation, avec `u` la part de tours actifs. `K` y compte aussi (dégâts contre le boss, et encaisse face à lui) quand le boss est connu. La force affichée et la durée du voyage ne sont pas corrigées.

- Garde : dégâts contre le boss de chacun × `1 - force × u × (1 - q)`.
- Venin : encaisse de l'équipe ÷ `1 + 0,4 × force moyenne × (1 - q moyen)`.
- Fauche : même forme, avec `(force - 1) / tous`, et 20 % de la note suit la vie du plus fragile.
- Renforts : la part `taille × PART_BOSS` de chaque bande passe des dégâts contre le boss aux dégâts contre les monstres.
- Rage : le poids du boss dans `cadence` passe de 0,4 à 0,5. Soif : l'encaisse du plus solide compte pour 10 % de plus.
- `debut` : dégâts × `1 + 0,5 (x - 1)` contre les monstres, `1 + 0,2 (x - 1)` contre le boss. `acheve`, `sang` et `contre` : `1 + 0,3 (x - 1)`, et `1 + 0,3 x` pour `contre`. `tient` : vie × 1,1. Les autres comptent pour 1.

Une fois la tenue trouvée, comparer sa réussite mesurée à celle de la tenue portée et garder la meilleure.

## 7. Sauvegarde (`S.v` = 7)

| Champ | Forme | Depuis la version 6 |
| --- | --- | --- |
| `heros[].comp` | `[clé ou null, clé ou null, clé ou null]` | trois `null` ; le choix s'ouvre selon le niveau |
| `S.rencontres` | 16 fois 0 ou 1 | 1 pour les rats et tout donjon déjà vaincu |
| `heros[].resetLibre` | 1 ou absent | 1 si un donjon dont le boss change est déjà ouvert |
| `S.annonce` | 1 ou 0 | 1 ; une partie neuve a 0 |
| `exp[].combat.plus` | voir section 6, ou absent | absent : ancien combat, ancienne issue, ancienne `vue` |

- Un enchaînement en cours finit son voyage à l'ancienne ; le départ suivant prend les nouvelles règles.
- `reparer` : compétence inconnue, d'une autre classe ou au-dessus du niveau, remise à `null` ; `rencontres` complété ; `plus` mal formé, expédition retirée comme un combat illisible.
- `lirePartie` accepte la version 7. Un onglet resté sur l'ancien jeu refusera cette partie en ligne ; `js/compte.js` a déjà un message qui invite à recharger la page, le testeur vérifie qu'il s'affiche.

**Prévenir les joueurs** : à la première ouverture, une fenêtre, une seule fois, après le rapport d'absence. « Les boss ont changé. Chacun a maintenant sa façon de combattre, et certains craignent un autre élément. » Suit la liste des boss changés **dont le codex connaît la faiblesse** (« le Pharaon : feu → eau »). Pour les autres, rien n'est dit. Puis : « Ta prochaine redistribution de points est offerte, pour chaque aventurier », si `resetLibre`, et « Tes aventuriers peuvent apprendre des compétences » avec un bouton. Aucune pièce ne change.

## 8. Chiffres à viser

Les réglages des sections 2 et 4 ont été mesurés. Les buts ci-dessous restent la référence ; les écarts connus sont notés.

- **Mécanique** : pour une équipe à 70 % de réussite, une parade nulle laisse au moins 45 %, une parade pleine donne au plus 90 %. Même borne pour toute équipe de 2 ou 3, quelle que soit sa composition.
- **Rats** : réussite sans rien et avec le premier marteau à 3 points près d'aujourd'hui.
- **Compétences** : chaque option vaut environ +1 % de force d'équipe pour un aventurier (1,5 à 2 % pour le second choix du guerrier et du prêtre). À 2 %, la partie durait quatre jours de moins, ou les équipes sans compétence étaient bloquées. Aucune option choisie plus de 70 % du temps par la meilleure équipe, sur les 16 donjons.
- **Durée** : l'équipe de référence n'a pas de compétence. Marges de `REF` relevées de 2 à 4 % dès le donjon 4, de 4 à 7 % dès le 9, et expérience baissée de 15 % dès la tour hantée. Écart visé : un jour et demi au plus sur la durée totale.
- **Gobelins** : le boss passe à l'élément de la référence, donc ses points de vie montent d'environ 20 % alors que le joueur arrive souvent avec l'arme de feu de l'apprenti. Marge baissée (0,93 vers 0,765) pour garder la réussite actuelle avec cette tenue.
- **Affichage** : écart de 5 points au plus avec 20 000 vrais combats quand tout est connu.

## 9. Par métier

- **Gameplay** : `MECA` par donjon, `COMPETENCES`, `COMPENSE`, `faibleBoss` ; `combattre`, `partir`, `force`, `statsHeros`, `combatLisible`, `diagnostic` (ajouter la parade la plus basse), `resoudre` (rencontre et cause) ; `choisirComp`, `coutComp`, `coutReset` gratuit une fois ; `migrer`, `reparer`. Mettre à jour `README.md`.
- **Équilibreur** : `calibrer.js` calcule et écrit `COMPENSE`, section 8, cibles de parade. `simuler.js` choisit des compétences.
- **Interface** : fiche du donjon (icône, nom, phrase, barre) ; codex ; cause de défaite ; vie des renforts et icône active dans le combat ; choix de compétence dans Aventuriers, une option par ligne à 320 px ; pastille et conseil « Brune peut apprendre une compétence » ; fenêtre d'annonce ; `choisirComp` protégé contre le double appui.
- **Artiste** : sept icônes (carapace, voile, venin, renforts, rage, fauche, soif). Les renforts réutilisent le sprite des monstres du donjon.
- **Scénariste** : une phrase par boss, 70 caractères au plus ; une par compétence, 60 au plus ; causes de défaite et annonce. Exemple : « Elle appelle sa meute deux fois. »
- **Testeur** : même graine sans `plus`, même combat qu'en version 6 ; expédition partie en version 6 ; migration des versions 2 à 6 ; estimation identique quelle que soit la mécanique non rencontrée ; annonce sans fuite ; équipes de 1, 2 et 3 ; deux prêtres ; renfort au seuil sur un coup mortel ; Relève et Dernier debout au même tour ; `faibleBoss` à quatre par élément et jamais égal à `resiste`.

## 10. Hors sujet

- Actions pendant le combat : le jeu est idle et le combat est fixé au départ.
- Immunités et boss qui exigent une classe : l'équipe du début dépend du hasard.
- Mécaniques dans les quatre premières salles : illisible, et chaque donjon a déjà ses statistiques indispensables.
- Nouvelles statistiques (« perce-armure ») : critique, précision et résistances suffisent.
- Arbre de compétences : trop de texte sur un téléphone.
- Spécialisations de forge et de guilde, donjon hebdomadaire, événements : livraison suivante. `combattre` reçoit une liste de mécaniques et non un numéro de donjon, elle pourra donc en composer d'autres.

## 11. À trancher

Rien ne contredit `CLAUDE.md`.
