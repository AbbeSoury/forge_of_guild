# Forge of the Guild

Jeu idle de navigateur : tu es le forgeron d'une guilde d'aventuriers. Tu forges leur équipement, ils vident les donjons.

## Jouer

Ouvre `index.html` dans un navigateur. Il n'y a rien à installer ni à compiler. La partie est enregistrée dans le navigateur.

## Le jeu en bref

- **Statistiques** : quatre éléments, vitalité, précision, critique, quatre résistances et butin.
- **Donjons** : huit, de 30 secondes à 8 heures. Chacun craint un élément, attaque avec un autre, et exige des statistiques précises à partir du deuxième.
- **Panoplies** : neuf, de cinq pièces chacune. Les plans tombent sur les boss. Porter plusieurs pièces d'une même panoplie donne un bonus.
- **Jets** : chaque pièce forgée a ses propres valeurs. Bien frapper à l'enclume donne de meilleurs jets, et on peut retremper une ligne.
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

Les tests se lancent avec Node, par exemple `node test/simuler.js 0.7 5`.
