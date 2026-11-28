# Dessein

**Fork d'[OpenCode](https://github.com/anomalyco/opencode)**, non affilié à l'équipe OpenCode. Le dossier et le dépôt s'appellent `beautycode` ; le produit s'appelle **Dessein**.

Dessein est un agent de code open source en terminal. Il garde le moteur d'OpenCode — serveur, boucle d'agent, fournisseurs de modèles, outils et sessions — et y ajoute une couche produit/design : sept agents spécialisés, des règles de qualité, un service de *tokens* (W3C, contrastes WCAG) et sa propre interface terminal. L'objectif est de construire des produits complets dont l'interface est dessinée, accessible et utilisable, pas générique.

## Pourquoi ce fork

OpenCode fournit l'agent ; Dessein décide de ce qu'il produit. La logique de design est portée par le plugin interne `@dessein/plugin`, avec des agents comme `art-director`, `ux-architect`, `ui-builder`, `critic` et `reviewer`. Les prompts et les règles sont des fichiers du projet, pas du code applicatif.

Le cœur d'OpenCode est forké au tag `v2.4.1`, puis `v2.4.2` a été fusionné comme répétition de la procédure de mise à jour. Chaque modification du cœur est justifiée et listée dans [`dessein/PATCHES.md`](dessein/PATCHES.md). Les clients web, desktop et VS Code ont été retirés : Dessein est uniquement un outil de terminal.

## Organisation du dépôt

| Chemin | Contenu |
| --- | --- |
| `packages/`, `script/`, fichiers à la racine | Cœur OpenCode forké |
| `dessein/packages/plugin` | `@dessein/plugin` et ses sept agents |
| `dessein/packages/tui` | Interface terminal de Dessein |
| `dessein/packages/tokens`, `lint`, `audit`, `guidance`, `review` | Services de design et de vérification |
| `dessein/agents`, `dessein/rules`, `dessein/directions`, `dessein/templates` | Contenu produit lu par les agents |
| [`dessein/docs/PLAN.md`](dessein/docs/PLAN.md), [`dessein/docs/ARCHITECTURE.md`](dessein/docs/ARCHITECTURE.md) | Feuille de route et architecture |

## Démarrer

```bash
bun install
bun run dev
```

Le binaire s'appelle `dessein`, la configuration `dessein.json` et les données sont stockées dans `~/.config/dessein` et `~/.local/share/dessein`. `dessein --version` indique la version de Dessein et la version d'OpenCode sur laquelle elle repose.

Vérifications disponibles : `bun run ci`, `bun run check:branding`, `bun run test:dessein` et `bun run test:opencode`.

## Confidentialité

Par défaut, les mises à jour, le partage, les automatisations et le plugin navigateur sont désactivés ; la compatibilité Claude Code aussi. Seule la récupération du catalogue de modèles quitte la machine. Le détail est dans le patch n° 6 de [`dessein/PATCHES.md`](dessein/PATCHES.md).

## Documentation

- [`dessein/README.md`](dessein/README.md) — présentation du projet
- [`dessein/docs/ARCHITECTURE.md`](dessein/docs/ARCHITECTURE.md) — architecture et distribution
- [`dessein/docs/PLAN.md`](dessein/docs/PLAN.md) — décisions et tâches
- [`dessein/PATCHES.md`](dessein/PATCHES.md) — modifications apportées à OpenCode
- [`CLAUDE.md`](CLAUDE.md) — contexte pour les agents qui travaillent dans le dépôt

## Licence

MIT. Dessein est un fork d'[OpenCode](https://github.com/anomalyco/opencode) (MIT) et n'est pas affilié à son équipe. Voir [`LICENSE`](LICENSE) et [`dessein/NOTICE`](dessein/NOTICE).
