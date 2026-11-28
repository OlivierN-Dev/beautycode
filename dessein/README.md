# Dessein

Un agent de code open source en terminal, fork d'OpenCode, qui construit des produits complets dont l'interface est dessinée, accessible et utilisable, pas générique.

> **État :** phase 1 (Fondations) terminée. Le binaire `dessein` (OpenCode v2.4.2) lance notre TUI avec l'agent `dessein` par défaut et les 5 sous-agents du MVP ; le plugin assemble prompts et règles, et fournit `palette_check`, `tokens_export` et `screen_status` ; le service `tokens` est complet ; rien n'est envoyé sur l'utilisateur par défaut. Les services `lint`, `audit`, `review` et `guidance`, les directions et le benchmark sont pour la phase 2 (`docs/PLAN.md`). Vérification complète : `bun run ci` depuis la racine.

## Arborescence

| Dossier | Contenu |
| --- | --- |
| `agents/` | Les 8 prompts : `dessein` et `dessein-plan` (principaux, Tab bascule de l'un à l'autre) et 6 sous-agents |
| `rules/` | Les 6 fichiers de règles (228 règles + 47 marqueurs) et leur format |
| `directions/` | Les directions artistiques de départ |
| `templates/` | Les modèles des documents copiés dans chaque projet, et les schémas JSON |
| `packages/` | Notre code : TUI (copie de celle d'OpenCode), plugin, services, tests de contrat et du binaire, CI (le code d'OpenCode est à la racine du dépôt) |
| `evals/` | Le benchmark |
| `docs/` | `PLAN.md` (décisions et tâches), `ARCHITECTURE.md` (architecture), `GRILLING.md` (lancer Claude Code) |
| `../CLAUDE.md` | Contexte lu automatiquement par Claude Code (à la racine du dépôt) |
| `PROMPTS.md` | Ce que reçoit chaque agent, dans quel ordre |
| `PATCHES.md` | Chaque modification du cœur d'OpenCode, avec sa raison |

## Licence

MIT. Dessein est un fork d'[OpenCode](https://github.com/anomalyco/opencode) (MIT) et n'est pas affilié à son équipe. Voir `NOTICE`.
