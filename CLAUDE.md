# Forge of the Guild

Jeu idle de navigateur, en français : le joueur est le forgeron d'une guilde et équipe ses aventuriers pour les donjons. Le `README.md` décrit le jeu et le rôle de chaque fichier. Pour les travaux qui touchent plusieurs métiers, voir le studio (`/studio`, dans `.claude/skills/studio/SKILL.md`).

## Ce qui est décidé

Ces choix viennent du propriétaire du jeu. On ne les change pas sans le lui demander.

- Le jeu tourne dans un navigateur et s'adresse au joueur en le tutoyant.
- C'est un jeu idle : on progresse en son absence, mais on peut aussi jouer activement. Les premiers donjons durent environ 30 secondes, les derniers des heures.
- L'absence est limitée : après 2 heures sans geste du joueur, page ouverte ou fermée, les équipes n'enchaînent plus. Le voyage en cours se termine, et la forge finit sa file.
- La profondeur vient de l'optimisation, dans l'esprit de Dofus : terre, feu, eau et agilité, des statistiques indispensables pour certains donjons, des panoplies que l'on mélange.
- La progression est lente : facile au début, puis de plus en plus dure.
- La forge produit tout ce qui se forge. Les arcs ne se forgent pas, ils s'achètent. Un aventurier ne porte que l'arme de sa classe.
- Les expéditions sont de vrais combats : chaque aventurier a sa vie, et l'équipe perd quand tous sont à terre. Le combat est fixé au départ par une graine, l'écran le rejoue.
- La boutique vend nettement plus cher que ce que coûte le butin en temps de jeu.
- La qualité d'une pièce est une chance qui dépend de la forge. Pas de mini-jeu d'adresse à l'enclume.
- Les graphismes sont des sprites en pixel art. Pas de rendu ASCII.
- Le journal se lit dans les paramètres, derrière l'écrou en haut à droite. Il n'est plus affiché en bas de page.
- Le recrutement et les expéditions simultanées se débloquent en améliorant la guilde.
- Chaque donjon laisse 5 à 10 matériaux, les plus rares à 0,2 ou 0,5 %, et ces chances montent avec la forge, la guilde et les aventuriers.

## Règles techniques

- JavaScript, HTML et CSS sans dépendance, sans module et sans compilation : `index.html` s'ouvre directement. Les scripts partagent la portée globale, dans l'ordre `data`, `core`, `sprites`, `scenes`, `nuage`, `ui`, `compte`.
- `js/core.js` et `js/nuage.js` ne touchent jamais au DOM : les tests les chargent dans Node.
- Les noms et les commentaires du code sont en français, dans le style compact des fichiers existants.
- Une partie enregistrée doit toujours se rouvrir. Tout changement de la forme de `S`, ou de l'ordre de `DONJONS`, `SETS` ou `MATS` (les parties les désignent par leur numéro), demande une étape dans `migrer()` et son test.
- `FORCE`, `COURBE`, `COMPENSE`, `COMPENSE_ECHO` et les `seuils` de `js/data.js` sont calculés par `test/calibrer.js` : on ne les écrit pas à la main.

## Vérifier

| Commande | Quand |
| --- | --- |
| `node test/regles.js` | après tout changement de règle ou de donnée (aucune ligne `ÉCHEC`) |
| `node test/nuage.js` | après un changement de la sauvegarde en ligne ; le `README.md` dit comment l'essayer avec un Firebase simulé |
| `node test/calibrer.js` | après un changement de donnée ; ajouter `ecrire` pour mettre `js/data.js` à jour |
| `node test/simuler.js 5 1 60` | après un changement d'équilibrage (environ 15 secondes ; un quatrième nombre ajoute des jours après la citadelle) |
