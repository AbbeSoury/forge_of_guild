# Forge of the Guild

Jeu idle de navigateur : tu es le forgeron d'une guilde d'aventuriers. Tu forges leur équipement, ils vident les donjons.

## Jouer

Ouvre `index.html` dans un navigateur. Il n'y a rien à installer ni à compiler. La partie est enregistrée dans le navigateur, et en ligne si le joueur crée un compte.

Le jeu a été essayé sur Chromium, Firefox 162 et WebKitGTK 2.52 (le moteur de Safari), de 320 à 1280 pixels de large, au doigt sur un téléphone simulé. Il reste à l'essayer sur un vrai iPhone et un vrai Android.

## Mise en ligne

Le jeu se publie sur GitHub Pages, à l'adresse <https://abbesoury.github.io/forge_of_guild/>. Chaque arrivée sur `main` lance `test/regles.js`, puis met le jeu à jour si tout passe (`.github/workflows/en-ligne.yml`). Il faut avoir activé Pages une fois : *Settings*, *Pages*, *Source : GitHub Actions*. Seuls `index.html`, `style.css`, `partage.png` et `js/` partent en ligne.

Les joueurs donnent leur avis par le bouton « Donner mon avis », dans les paramètres (l'écrou en haut à droite). Les avis publiés arrivent dans les [issues du dépôt](https://github.com/AbbeSoury/forge_of_guild/issues).

## Le jeu en bref

- **Premiers pas** : six étapes guidées pour une nouvelle partie, de la première pièce au premier niveau. La consigne reste en haut, le bouton à toucher est entouré, et on peut passer. « Comment jouer », dans les paramètres, redit l'essentiel.
- **Statistiques** : quatre éléments (terre, feu, eau et agilité), vitalité, précision, critique, quatre résistances et butin.
- **Donjons** : seize, de 30 secondes à 12 heures. Une équipe peut enchaîner les voyages, jusqu'à 2 heures sans nouvelles du joueur. Les monstres et leur boss craignent chacun un élément, attaquent avec un autre, et le donjon exige des statistiques précises à partir du troisième.
- **Combats** : quatre salles puis le boss, tour par tour. Les coups varient, un aventurier à zéro tombe et ne frappe plus, et l'équipe perd quand tous sont à terre. Elle rentre alors plus tôt, avec un butin réduit. La réussite affichée est mesurée sur 400 combats joués avec l'équipe.
- **Boss** : chacun a sa façon de combattre (garde, venin, renforts, rage, coup spécial, soif), que l'on découvre en l'atteignant. Les statistiques la parent : critique, précision, résistances, vitalité. Après une défaite, le journal dit ce qui a pesé.
- **Compétences** : trois choix par aventurier, aux niveaux 10, 30 et 45. Le premier est gratuit, en changer coûte un tiers d'une redistribution.
- **Panoplies** : trente-trois. Dix-sept grandes de cinq pièces, dont les plans tombent sur les boss, et seize petites de trois ou quatre pièces, laissées par les monstres. Les petites ont seules une amulette et une ceinture : on les mélange aux grandes. Porter plusieurs pièces d'une même panoplie donne un bonus.
- **Équiper vite** : un bouton met à un aventurier la meilleure tenue du stock pour le donjon choisi.
- **Classes** : guerrier, archer, lancier, duelliste, mage, voleur, prêtre et berserker. Chacun ne porte que l'arme de sa classe. La forge produit tout sauf les arcs et les bâtons, qui s'achètent.
- **Recrutement** : le bureau de recrutement, une amélioration de la guilde, fait venir des candidats toutes les 4 heures. Certains ont un talent.
- **Butin** : 5 à 10 matériaux par donjon, de 0,2 % à 100 % de chance par monstre. Les butins rares montent avec la forge, la guilde et le niveau de l'équipe. Les plus rares servent à sublimer ou à éveiller une pièce, de plus en plus cher avec son rang.
- **Magasin** : un seul écran, trois volets. Équipements range tes pièces : tu les équipes, les améliores, les vends ou les fonds. Matériaux liste ce que tu as, à vendre ou à acheter, toujours moins cher à la vente qu'à l'achat. Marchand vend les arcs et les bâtons.
- **Plans** : la fiche d'un donjon montre chaque plan qu'il peut donner, trouvé ou non.
- **Jets** : chaque pièce forgée a une qualité tirée au sort, de grossière à chef-d'œuvre. Le foyer, l'enclume et les outils améliorent les chances. On peut retremper une ligne.
- **Codex** : tuer des monstres révèle leurs faiblesses (100 et 250), puis donne des bonus permanents contre eux (500, 2 000 et 5 000). Il s'ouvre en haut à droite, à gauche de l'écrou ; un second toucher le referme.
- **Menace** : chaque donjon vaincu peut être refait en plus dur, pour plus de butin et d'expérience.
- **Façons** : à l'enclume, tu choisis ce que la pièce gagne et ce qu'elle perd. La forge lente donne de meilleures chances de qualité.
- **Écran de la forge** : le carnet de plans, la pièce sur l'enclume et ses réglages. Les commandes, les améliorations (Atelier) et le visiteur ont chacun leur volet.
- **Commandes** : la guilde demande trois pièces toutes les 4 heures, contre une récompense. Si elle veut une pièce renforcée, elle rembourse aussi l'or du renforcement. Une pièce libre se renforce et se livre depuis la commande.
- **Poinçons** : vaincre un donjon en menace 4 y pose ta marque, avec un petit bonus permanent. Il y en a seize, après le dernier boss compris.
- **Voies** : quatre choix exclusifs, deux pour la forge et deux pour la guilde, qui s'ouvrent avec les améliorations. Le premier est gratuit, en changer se paie.
- **Écho de la semaine** : un donjon déjà vaincu revient le lundi avec une autre façon de combattre, en trois degrés. Chaque degré se gagne une fois par semaine.
- **Visiteurs** : environ un par jour, avec deux offres au choix. Il attend le joueur aussi longtemps qu'il faut.
- **Aides d'enclume** : soufflet, main sûre et braise, gagnés avec les échos et les visiteurs, une par pièce.
- **Lieux** : chaque écran a son décor et ses couleurs, et celui des donjons prend les teintes du donjon affiché. Le combat se regarde en grand en haut de l'écran Donjons.
- **Paramètres** : l'écrou en haut à droite ouvre le journal, le compte en ligne, l'export, l'import et l'avis.
- **Une pièce, une équipe** : une pièce retirée à un aventurier en route n'est disponible qu'à son retour.

## Le code

| Fichier | Rôle |
| --- | --- |
| `js/data.js` | Toutes les données et tous les réglages d'équilibrage |
| `js/core.js` | Les règles du jeu, sans affichage |
| `js/sprites.js` | Les sprites en pixel art, écrits en texte |
| `js/scenes.js` | Les grands décors animés : un par lieu, et le combat |
| `js/nuage.js` | Le compte et la partie en ligne, sans affichage |
| `js/ui.js` | L'affichage, les clics et la boucle de temps |
| `js/compte.js` | L'écran du compte et le rythme des sauvegardes en ligne |
| `firebase/` | Les règles de la base en ligne et le réglage du simulateur |
| `test/regles.js` | Vérifie les règles |
| `test/nuage.js` | Vérifie la sauvegarde en ligne |
| `test/calibrer.js` | Recalcule la difficulté des donjons (`FORCE`, `COURBE`, `COMPENSE`, `COMPENSE_ECHO` et `seuils` dans `data.js`) |
| `test/simuler.js` | Simule un joueur jusqu'au dernier donjon pour vérifier la progression |

Les tests se lancent avec Node, par exemple `node test/simuler.js 5 1 60` (visites par jour, graine, jours au maximum, puis jours joués après la citadelle). On peut y ajouter `voies=fournee,refonte` pour imposer des voies, et `echo=non` ou `visiteurs=non` pour s'en passer.

## La sauvegarde en ligne

Le compte (e-mail et mot de passe) et les parties sont chez Firebase, sans bibliothèque : `js/nuage.js` appelle ses adresses directement. Tant que `cle` et `projet` sont vides en haut de ce fichier, le bouton n'apparaît pas et le jeu reste local. Ces deux valeurs sont publiques : la protection vient de `firebase/firestore.rules`, à publier dans la console à chaque changement.

La partie part en ligne au plus toutes les deux minutes quand le joueur a agi, et quand il quitte la page. Le serveur refuse un envoi si un autre appareil a joué entre-temps. Si un seul appareil a joué, l'autre reprend sa partie sans rien demander. Si les deux ont joué, le joueur choisit, et la partie écartée est mise de côté.

`node test/nuage.js` vérifie ces règles. Pour essayer aussi le réseau avec un Firebase simulé (Java nécessaire), depuis `firebase/` : `npx firebase-tools@15 emulators:exec --project demo-forge "node ../test/nuage.js emulateur"`.

## Le studio

Le dépôt contient une équipe de sous-agents Claude Code (`.claude/agents/`) : directeur créatif, équilibreur, développeur gameplay, développeur interface, artiste pixel art, scénariste et testeur. Dans Claude Code, `/studio` suivi d'une demande joue le producteur : il répartit le travail, assemble et fait tester. On peut aussi appeler un seul métier, par exemple « demande au testeur de vérifier le magasin ».
