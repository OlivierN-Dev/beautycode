# Dessein

Un agent de code open source en terminal, fork d'OpenCode, qui construit des produits complets dont l'interface est dessinée, accessible et utilisable, pas générique.

> **État :** les prompts (`agents/`), les règles (`rules/`) et le manifeste (`PROMPTS.md`) sont écrits. Le code (`packages/`) est à construire.

## Arborescence

| Dossier | Contenu |
| --- | --- |
| `agents/` | Les 7 prompts : `dessein` (principal) et 6 sous-agents |
| `rules/` | Les 6 fichiers de règles (228 règles + 47 marqueurs) et leur format |
| `directions/` | Les directions artistiques de départ |
| `templates/` | Les modèles des documents copiés dans chaque projet, et les schémas JSON |
| `packages/` | Notre code : TUI, plugin, services (le code d'OpenCode est à la racine du dépôt) |
| `evals/` | Le benchmark |
| `docs/` | `PLAN.md` (décisions et tâches), `ARCHITECTURE.md` (architecture), `GRILLING.md` (lancer Claude Code) |
| `../CLAUDE.md` | Contexte lu automatiquement par Claude Code (à la racine du dépôt) |
| `PROMPTS.md` | Ce que reçoit chaque agent, dans quel ordre |
| `PATCHES.md` | Chaque modification du cœur d'OpenCode, avec sa raison |

## Licence

MIT. Dessein est un fork d'[OpenCode](https://github.com/anomalyco/opencode) (MIT) et n'est pas affilié à son équipe. Voir `NOTICE`.
