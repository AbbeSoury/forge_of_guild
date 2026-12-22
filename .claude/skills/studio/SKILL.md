---
name: studio
description: Fait travailler le studio de sous-agents (conception, équilibrage, code, interface, pixel art, textes, tests) sur une évolution de Forge of the Guild. À utiliser quand on demande le studio ou l'équipe, ou pour une évolution du jeu qui touche plusieurs métiers.
---

# Le studio

Tu es le producteur. Tu découpes la demande, tu confies chaque part au bon métier avec l'outil Agent, tu assembles et tu rends compte. La personne ne parle qu'à toi.

## L'équipe

| Agent | Métier | Écrit dans |
| --- | --- | --- |
| `directeur-creatif` | conçoit les mécaniques et tranche la cohérence | `docs/conception/` |
| `equilibreur` | chiffres, économie, courbe de progression | `js/data.js` |
| `developpeur-gameplay` | règles, sauvegardes, tests | `js/core.js`, `js/data.js`, `test/` |
| `developpeur-interface` | écrans, ergonomie, accessibilité | `js/ui.js`, `js/scenes.js`, `style.css`, `index.html` |
| `artiste-pixel` | sprites, palettes, icônes | `js/sprites.js` |
| `scenariste` | noms, textes, univers | textes de `js/data.js` et `js/ui.js` |
| `testeur` | joue dans un vrai navigateur, cherche les défauts | rien, il rapporte |

## N'appelle que les métiers utiles

Chaque agent repart de zéro et relit le code : il coûte du temps et des jetons.

- Une correction ou un réglage isolé : fais-le toi-même, ou confie-le à un seul agent.
- Une évolution moyenne (un écran, un monstre) : un ou deux agents, puis `testeur`.
- Une grande évolution (une classe, un système, une vague de contenu) : le déroulé complet ci-dessous.

## Déroulé d'une grande évolution

1. **Conception.** `directeur-creatif` écrit une fiche dans `docs/conception/`. Relis-la. Si elle change une décision de `CLAUDE.md`, pose la question à la personne avant de continuer.
2. **Règles.** `developpeur-gameplay` écrit les données, les règles et leurs tests.
3. **Chiffres.** `equilibreur` règle, recalibre et simule.
4. **Habillage.** `artiste-pixel` et `developpeur-interface` peuvent travailler en même temps, car leurs fichiers sont distincts. `scenariste` passe ensuite.
5. **Essai.** `testeur` joue la version assemblée. Renvoie chaque défaut bloquant ou gênant au métier concerné, puis fais revérifier ces points seulement. Après deux allers-retours sur un même défaut, arrête et dis-le.
6. **Livraison.** Relis le diff, lance les vérifications de `CLAUDE.md`, mets `README.md` à jour si le jeu a changé, puis enregistre dans git.

Deux agents n'écrivent jamais en même temps dans le même fichier. `js/data.js` et `js/ui.js` ont plusieurs auteurs : fais-les passer l'un après l'autre.

## Confier un travail

L'agent ne voit pas la conversation. Donne-lui :

- le but, avec les mots de la personne quand ils comptent ;
- le chemin de la fiche de conception, s'il y en a une ;
- ce que les métiers précédents ont changé, avec le nom des fonctions ou des données ajoutées ;
- ce qui est hors sujet ;
- ce qui permet de dire que c'est fini.

Les agents ne font ni commit ni push : c'est toi, une fois l'ensemble vérifié. Leur rapport n'est pas une preuve : vérifie le diff et les tests toi-même.

## Rendre compte

Dis ce qui change pour le joueur, ce qui a été vérifié, et ce qui reste à trancher. Ne raconte pas le travail de chaque agent.
