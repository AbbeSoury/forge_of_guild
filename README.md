# Forge of the Guild

Jeu idle de navigateur : tu es le forgeron d'une guilde d'aventuriers. Tu forges leur équipement, ils vident les donjons.

## Jouer

Ouvre `index.html` dans un navigateur. Il n'y a rien à installer ni à compiler. La partie est enregistrée dans le navigateur.

## Le jeu en bref

- **Statistiques** : quatre éléments (terre, feu, eau et agilité), vitalité, précision, critique, quatre résistances et butin.
- **Donjons** : huit, de 30 secondes à 8 heures. Les monstres et leur boss craignent chacun un élément, attaquent avec un autre, et le donjon exige des statistiques précises à partir du deuxième.
- **Panoplies** : neuf, de cinq pièces chacune. Les plans tombent sur les boss. Porter plusieurs pièces d'une même panoplie donne un bonus.
- **Classes** : guerrier, archer, lancier et duelliste. Chacun ne porte que l'arme de sa classe. La forge produit tout sauf les arcs, qui s'achètent.
- **Stock et boutique** : tu vends matériaux et équipements contre de l'or, et tu achètes les matériaux au prix fort.
- **Jets** : chaque pièce forgée a une qualité tirée au sort, de grossière à chef-d'œuvre. Le foyer, l'enclume et les outils améliorent les chances. On peut retremper une ligne.
- **Codex** : tuer des monstres révèle leurs faiblesses (100 et 250), puis donne des bonus permanents contre eux (500, 2 000 et 5 000).
- **Menace** : chaque donjon vaincu peut être refait en plus dur, pour plus de butin et d'expérience.

## Le code

| Fichier | Rôle |
| --- | --- |
| `js/data.js` | Toutes les données et tous les réglages d'équilibrage |
| `js/core.js` | Les règles du jeu, sans affichage |
| `js/sprites.js` | Les sprites en pixel art, écrits en texte |
| `js/ui.js` | L'affichage, les clics et la boucle de temps |
| `test/regles.js` | Vérifie les règles |
| `test/calibrer.js` | Recalcule la difficulté des donjons (`FORCE` dans `data.js`) |
| `test/simuler.js` | Simule un joueur jusqu'au dragon pour vérifier la progression |

Les tests se lancent avec Node, par exemple `node test/simuler.js 5`.
