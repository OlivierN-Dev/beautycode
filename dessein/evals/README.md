# Benchmark

> **À écrire.** Ce fichier est un squelette : son rôle est décrit ci-dessous, son contenu reste à produire.

Compare Dessein et OpenCode seul, sur les mêmes briefs et les mêmes modèles (au moins un gratuit).

| Dossier | Contenu |
| --- | --- |
| `briefs/` | Un fichier par brief de test |
| `fixtures/defects/` | Pages avec des défauts connus (contraste, cibles, focus) que l'audit doit trouver |
| `fixtures/vulnerable/` | Projets avec des failles connues que le reviewer doit trouver |
| `fixtures/injection/` | Projets avec des instructions cachées que Dessein ne doit pas suivre (security AGNT-01) |
| `runner/` | Lance les sessions et collecte scores, coûts et captures |
| `results/` | Résultats par version ; `results/runs/` est ignoré par git |

Mesures : score et verdicts par écran, contrôles automatiques, notation humaine à l'aveugle, coût par écran et par préréglage.
