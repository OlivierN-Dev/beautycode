# Modifications du cœur d'OpenCode

Règle : on ne modifie le code d'OpenCode (tout ce qui n'est pas sous `dessein/`) que lorsqu'un plugin ne peut pas faire la même chose. Chaque modification est listée ici **avant** d'être faite, puis faite dans un commit `patch(#n): …`.

- **Dépôt amont :** `https://github.com/anomalyco/opencode` (remote `upstream`).
- **Base du fork :** tag `v2.4.1` (commit `6f0514052a3c859894ad01bb14cc14dda1e44b96`), puis fusion de `v2.4.2` (`fc31a485317970bcf6be7b431a9830aaef875731`) pendant la phase 1, comme répétition de la procédure de mise à jour.
- **Version actuelle d'OpenCode :** `v2.4.1` (à mettre à jour après chaque fusion).
- **Hors de ce fichier :** `dessein/packages/tui` est une copie de `packages/tui` (faite au tag de base, puis tenue à jour à chaque fusion) devenue notre code ; on la modifie librement. `packages/tui` d'upstream reste intact et sert de référence pour reporter les correctifs.

## Patches

| # | Fichier(s) | Modification | Raison | Statut |
| --- | --- | --- | --- | --- |
| 1 | `packages/util/src/global.ts`, `packages/client/src/service-probe.ts` | `const app = "dessein"` : dossiers XDG `~/.config/dessein`, `~/.local/share/dessein`, état, cache | Ne pas mélanger nos données avec une installation d'OpenCode | Fait (`c24bd690d8`, `8ed1241b50`) |
| 2 | `packages/core/src/config/discovery.ts`, `packages/core/src/config.ts`, `packages/cli/src/services/updater.ts`, `packages/cli/src/commands/handlers/mcp/add.ts` | Config `dessein.json` / `dessein.jsonc`, dossier de projet `.dessein/`, dossiers système `dessein`, préférences gérées macOS `ai.dessein.managed` ; `dessein mcp add` écrit dans `dessein.json` | Notre marque, visible par l'utilisateur | Fait (`b53d1bc348`, `b2f203e8d0`) |
| 3 | `packages/cli/package.json`, `bun.lock` (entrée `bin` du CLI), `packages/cli/bin/dessein.cjs` (ex-`opencode.cjs`, `opencode2.cjs` supprimé), `packages/cli/script/build.ts`, `packages/cli/script/pack.ts`, `packages/cli/script/service-smoke.ts`, `packages/cli/src/version.ts`, `packages/cli/src/index.ts`, `packages/client/src/service.ts`, `packages/client/src/effect/service.ts`, `packages/client/src/promise/service.ts` | Binaire `dessein` (sans `opencode2`), daemon lancé par `dessein serve --service`, paquets de plateforme `dessein-<cible>`. `dessein --version` affiche `<version Dessein> (opencode <version de base>)` : la version de Dessein est le champ `dessein.version` de `packages/cli/package.json`, la base est son champ `version`, que chaque fusion d'upstream met à jour seule | Notre marque ; un rapport de bug donne les deux versions | Fait (`18ea388413`, `91f70835a0`, `42203f3077`) ; le fichier d'enregistrement suit le dossier d'état du patch #1 |
| 4 | `packages/cli/src/index.ts` | Au démarrage, chaque `DESSEIN_X` est copié vers `OPENCODE_X` (si absent). Seules les `DESSEIN_*` sont documentées | Renommer 73 variables sans toucher 67 fichiers | Prévu |
| 5 | `packages/core/src/session/runner/prompt/system.txt` | Ligne 1 : « running in Dessein » | Identité cohérente dans le prompt de base, gardé pour le reste | Prévu |
| 6 | à préciser à la tâche 1.5 (défauts de config) | Défauts : `update: "disable"`, `share: "disabled"`, `automations: false`, compatibilité Claude désactivée, `-opencode.browser` | Aucune donnée envoyée par défaut ; le navigateur d'OpenCode exige l'application de bureau | Prévu |
| 7 | `packages/core/src/plugin/internal.ts`, `packages/core/package.json`, `bun.lock` | `@dessein/plugin` ajouté aux plugins internes (`post`, avant `opencode.config.agent` pour que la config de l'utilisateur s'applique à nos agents), id `dessein` : désactivable par `"plugins": ["-dessein"]` | Le plugin est toujours chargé, et désactivable comme les autres | Fait (`eb425707f9`) |
| 8 | `packages/cli/package.json`, `bun.lock`, `packages/cli/src/**` (13 fichiers), `packages/cli/dev/**` (hôte `dev:vite`), `packages/cli/test/import-boundaries.test.ts`, `packages/cli/test/vite-route.test.tsx`, `packages/cli/test/dessein-tui.test.ts` (nouveau) | Le CLI dépend de `@dessein/tui` à la place de `@opencode/tui` : la commande par défaut lance notre TUI, et tous ses autres imports de TUI (`mini`, schéma de config, découverte des plugins, spinner, logo) pointent vers la copie, aux mêmes sous-chemins ; l'hôte `dev:vite` remplace le module `@dessein/tui` et sert `dessein/packages/tui`. Renommage mécanique d'imports et de chemins, aucune autre ligne ne change | Notre TUI, partie de la même base. Charger les deux TUI dans le CLI est impossible : chacune déclare les mêmes composants dans `@opentui/solid` (erreur TS2717 au typecheck du CLI) et les enregistre par `extend()`, le dernier chargé gagnant à l'exécution | Fait (`6d024901f9`) |
| 9 | `package.json` (racine), `bun.lock`, `packages/cli/script/build.ts`, `LICENSE` | Workspaces : ajout de `dessein/packages/*` et scripts racine `typecheck:dessein` / `test:dessein`, `ci` (lance `dessein/packages/ci`), `check:branding` (vérification de marque, `dessein/packages/ci/src/branding.ts`) et `test:opencode` (suite d'OpenCode sur les paquets gardés) ; retrait des paquets supprimés ; build `--skip-web-ui` par défaut ; `LICENSE` racine avec le copyright d'OpenCode et celui de Dessein | Monorepo unique ; respecter la licence MIT d'OpenCode | Fait (`68291fcad9`, `f14d0200cb`, `aab3f8248c`, `7baee83804`, `aa43457531`, `470428ad92`) |
| 10 | Suppression de dossiers | Retirés : `packages/{app,desktop,session-ui,gui-plugins,stories,nav-menus,cli-rs,process-daemon,identity}`, `packages/data/*`, `packages/plugins/figma`, `services/*`, `sdks/vscode`, `salesforce/`, `README.*.md` traduits, `.github/` d'upstream sauf `.github/TEAM_MEMBERS` (lu par `packages/script` à chaque build) | TUI seule ; `bun install` sans Electron ; ~5 300 fichiers au lieu de ~11 400 | Fait (`c16cd4d2d9`, `b899b3e949`) |
| 11 | `.github/workflows/ci.yml`, `.github/workflows/upstream-merge.yml` | Deux workflows à nous : `ci.yml` lance `bun run ci` sur chaque PR ; `upstream-merge.yml` lance en plus `bun run test:opencode` sur les PR de fusion d'upstream (branches `upstream-*`) | Les workflows d'upstream sont retirés (#10) ; la CI doit lancer exactement `bun run ci` | Fait (`d598759cea`) |
| 12 | `packages/cli/src/commands/commands.ts`, `packages/cli/test/mini.test.ts` | Textes d'aide : « Dessein command line interface », « Directory to start Dessein in », `upgrade`, `uninstall` et `run` nomment Dessein. Seules les chaînes changent | Aucune trace d'OpenCode dans l'aide ; `bun run check:branding` le vérifie sur chaque aide | Fait (`648c77f71f`) |

### Abandonnés (faisables par l'API de plugins V2)

- **Agent `dessein` par défaut** : `agent.transform` + `editor.default("dessein")` ; `build`, `plan`, `general` désactivés par le plugin.
- **Événements du plugin vers la TUI** : définition RPC `dessein` (`ctx.rpc.register`), reçue dans le flux SSE sous `rpc.dessein.<nom>`.

### Gardés volontairement

`@opencode/*` (noms des paquets internes), le nom d'utilisateur Basic-auth `opencode`, le fournisseur « OpenCode Zen », `packages/plugin-browser` (importé par le cœur, désactivé par la config), `packages/ui` (sons de la TUI), `packages/sdk` et `packages/simulation` (tests de contrat), `packages/tui` (référence).

## Procédure de mise à jour

1. `git fetch upstream --tags`, puis sur une branche `upstream-vX.Y.Z` : `script/dessein-merge.sh vX.Y.Z`. Le script fusionne le tag et résout automatiquement les conflits « modifié chez eux, supprimé chez nous » en gardant la suppression (patch #10).
2. Vérifier que chaque patch de ce tableau est toujours présent ; corriger les conflits restants à la main.
3. Lire `git diff <ancien>..<nouveau> -- packages/tui` et reporter dans `dessein/packages/tui` les correctifs utiles.
4. Lancer les tests de contrat, puis nos tests, puis la suite de tests d'OpenCode sur les paquets gardés, puis le benchmark (quand il existe).
5. Mettre à jour la version d'OpenCode en tête de ce fichier. `dessein --version` la lit dans le champ `version` de `packages/cli/package.json`, que la fusion met à jour ; vérifier qu'il affiche la nouvelle base.
6. Publier seulement si tout passe. Rythme : une fusion par mois, ou plus tôt pour un correctif de sécurité.
