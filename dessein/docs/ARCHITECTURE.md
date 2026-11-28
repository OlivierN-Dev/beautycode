# Architecture de Dessein

Version du 28 novembre 2026, à jour à la fin de la phase 1 (décisions détaillées et numérotées dans `docs/PLAN.md`). Source de vérité pour l'architecture ; les détails de comportement des agents sont dans `agents/`, les règles dans `rules/`, l'assemblage des prompts dans `PROMPTS.md`.

## En une phrase

Dessein est un fork complet d'OpenCode : on garde le moteur (serveur, boucle d'agent, tous les fournisseurs de modèles, outils, sessions), on part de sa TUI pour la refaire à notre façon, et un plugin interne porte toute la logique design.

## Le dépôt

`beautycode/` est la racine du fork de `anomalyco/opencode` (remote `upstream`, tag figé dans `PATCHES.md`). Le code d'OpenCode garde sa place (`packages/core`, `server`, `cli`, `client`, `plugin`…). Tout ce qui est à nous vit sous `dessein/` :

| Chemin | Contenu |
| --- | --- |
| `dessein/agents/`, `rules/`, `directions/`, `templates/` | Contenu du produit, intégré au binaire à la compilation |
| `dessein/packages/plugin` | `@dessein/plugin`, plugin interne du serveur |
| `dessein/packages/tui` | `@dessein/tui`, copie de `packages/tui` (tenue à jour à chaque fusion) devenue notre code |
| `dessein/packages/{tokens,lint,audit,review,guidance}` | Services, indépendants d'OpenCode et de la TUI |
| `dessein/packages/contract-tests` | Tests de contrat avec le serveur d'OpenCode |
| `dessein/packages/binary-test` | Tests du binaire compilé (nom, `--version`, daemon, dossiers XDG) |
| `dessein/packages/ci` | `bun run ci`, vérification de marque, script de fusion d'upstream |
| `dessein/evals/`, `dessein/docs/` | Benchmark, documentation |

Les paquets internes `@opencode/*` ne sont pas renommés (privés, et renommer rendrait chaque fusion ingérable).

## Les 4 couches

1. **TUI Dessein** (`dessein/packages/tui`) : OpenTUI 0.9.9 + SolidJS, partie de la TUI d'OpenCode. Parle au serveur par `@opencode/client` (HTTP + événements SSE). Nos vues passent d'abord par l'API de plugins TUI (pages, panneaux, emplacements, commandes) ; on n'édite la copie que pour ce qu'aucun plugin ne peut faire (accueil, fil de session, saisie, thème par défaut).
2. **Serveur OpenCode** : gardé, modifié le moins possible ; chaque modification dans `PATCHES.md`.
3. **`@dessein/plugin`** : plugin interne (API V2), déclaré dans `core/src/plugin/internal.ts`. Agents, règles par agent, outils, hooks, commandes, machine à états des écrans, score, budget, serveur de dev du projet.
4. **Services** (`tokens`, `lint`, `audit`, `review`, `guidance`) : ils prennent des fichiers ou une URL et renvoient du JSON.

En dessous : le projet de l'utilisateur, avec son dossier `dessein/` (mémoire du projet, versionné) et son dossier `.dessein/` (config d'OpenCode renommée : agents, commandes, plugins locaux).

## Ce qu'on garde, ce qu'on refait

| Composant d'OpenCode | Décision |
| --- | --- |
| Serveur HTTP + événements, daemon de service | Gardés (daemon renommé `dessein serve --service`) |
| Boucle d'agent, sous-agents, permissions | Gardés |
| Fournisseurs de modèles, OpenCode Zen, catalogue models.dev | Gardés |
| Outils de code, LSP, MCP | Gardés |
| Sessions (SQLite) | Gardées |
| Système de plugins V2 | Gardé : notre point d'entrée |
| TUI | Copiée dans `dessein/packages/tui` et refaite à notre façon ; le CLI ne dépend plus que de la copie (patch #8) |
| Agents par défaut | `build`, `plan`, `general` désactivés ; `explore` gardé en sous-agent caché ; nos 7 agents ajoutés par le plugin (`dessein` par défaut et `dessein-plan`, principaux ; `art-director`, `ux-architect`, `ui-builder`, `critic`, `reviewer`) ; `backend` attend la v1 |
| Prompt de base par famille de modèle | Gardé (il apprend l'usage des outils) ; première ligne renommée |
| Thèmes | Thème `dessein` par défaut (JSON, schéma de `@opencode/theme`, clair et sombre ; en phase 1, copie renommée du thème d'OpenCode : `dessein/packages/tui/src/theme/assets/v2/dessein.json`) ; les thèmes d'OpenCode restent proposés |
| Nom, binaire, config, chemins, variables | `dessein`, `dessein.json(c)`, `~/.config/dessein` et autres dossiers XDG, `.dessein/`, `DESSEIN_*` (traduites en `OPENCODE_*` au démarrage) |
| Clients web, desktop, VS Code, services cloud | Supprimés du fork |
| Navigateur d'OpenCode (`plugin-browser`) | Désactivé : il exige l'application de bureau |
| Compatibilité Claude (`.claude/`, `CLAUDE.md`) | Désactivée par l'hôte (réactivable par `DESSEIN_ENABLE_CLAUDE_CODE=1`) ; `AGENTS.md` du projet gardé |
| Envoi de données | Rien par défaut : mise à jour, partage et automatisations désactivés ; seule requête qui quitte la machine : le catalogue de modèles (`https://models.opencode.ai`, GET, aucune donnée sur l'utilisateur), coupée par `DESSEIN_DISABLE_MODELS_FETCH=1` (et signalée par `dessein doctor` en phase 2) |
| Sondes des modèles locaux | Gardées : au démarrage, l'hôte interroge `127.0.0.1:1234` (LM Studio), `127.0.0.1:11434` (Ollama) et `127.0.0.1:8000` (vLLM) pour trouver un modèle local. Elles ne comptent pas comme requêtes sortantes : elles restent sur la boucle locale, ne quittent jamais la machine et ne portent rien sur l'utilisateur ni son code. La promesse « rien n'est envoyé » porte sur ce qui quitte la machine ; le test de contrat ne tolère que des hôtes de boucle locale (`127.0.0.1`, `localhost`, `[::1]`) en plus du catalogue |
| Notifications vers téléphone (`packages/core/src/push/*`, depuis v2.4.2) | Gardées, sans effet par défaut (vérifié le 28 novembre 2026). Le serveur surveille toujours les fins de tour, les questions et les demandes de permission, mais n'envoie rien tant qu'aucun téléphone n'est enregistré (`PushList.hasDevices()`). Un téléphone ne s'enregistre que par l'API du serveur (routes `push`, appelées par l'application mobile d'OpenCode une fois appairée par la commande explicite `dessein pair` ; ni le CLI ni notre TUI ne les appellent), avec une URL de rappel limitée aux relais d'Anomaly (`opencode-notify-relay.anomalyco.workers.dev`, `notify.dev.opencode.ai`). Une fois un téléphone enregistré, chaque notification (titre de la session, texte d'une question, action et ressources d'une permission) part chiffrée pour ce téléphone vers ce relais. La liste vit dans la base de Dessein (dossiers `dessein`), donc un téléphone enregistré auprès d'OpenCode ne reçoit rien de Dessein |
| Mises à jour | Aucune avant la première version de Dessein (patch #14) : `dessein upgrade` / `update` refuse avec un message clair, sort en erreur et ne fait aucune requête ; `/update` dans la TUI répond que les mises à jour ne sont pas disponibles. Le canal d'OpenCode (`opencode.ai`) installerait OpenCode. Un canal à nous viendra avec la première version publiée |
| Défauts de config | Document sans chemin, de plus basse priorité, chargé par l'hôte (patch #6) : `update: "disable"`, `share: "disabled"`, `automations: false`, `plugins: ["-opencode.browser"]`. Toute config de l'utilisateur les remplace ; `dessein debug config` les montre. Le CLI lit sa politique de mise à jour dans ses propres fichiers de config globale et traite `update` absent comme `"disable"` |

## Ce que permet l'API de plugins (vérifié sur v2.4.2)

| Besoin | Mécanisme | Patch ? |
| --- | --- | --- |
| Déclarer nos agents, l'agent par défaut | `ctx.agent.transform` (`update`, `default`, `remove`) | Non |
| Prompt de l'agent + règles | Champ `instructions` de l'agent (depuis v2.4.2), forme `{ selected, unselected }` : le texte est envoyé tel quel tant que l'agent est choisi, puis une note de sortie une fois quand la session change d'agent. OpenCode le place à la fin de ses propres instructions (fichiers du projet, compétences, date, environnement), donc après `<env>`. Le champ porte les règles pour petit contexte (sections `Condensed`) : OpenCode compte les instructions avant le hook `context`, et les règles complètes faisaient compacter un modèle de 32k dès le premier tour. Le hook `context` les remplace par les règles complètes quand le modèle a au moins 64k tokens de contexte. On laisse `system` vide : il remplacerait le prompt de base. Sur v2.4.1, ces couches passaient par `ctx.session.hook("context")`, juste après le prompt de base (décision de l'utilisateur du 27 novembre 2026, appliquée à la fusion de v2.4.2) | Non |
| Température de l'agent | Sur v2.4.1 comme sur v2.4.2, `request.body` d'un agent n'est pas envoyé au modèle : le hook `context` pose `options.temperature` (si rien d'autre ne l'a fixée) | Non |
| Mémoire du projet par agent | `ctx.session.hook("context")` (modifie `system[]`, connaît l'agent) | Non |
| Outils Dessein | `ctx.tool.transform` ; un résultat peut contenir des fichiers `data:image/...` que le modèle reçoit en image | Non |
| Lint après chaque écriture | `ctx.tool.hook("execute.after")` sur les outils d'édition | Non |
| Commandes | `ctx.command.transform` | Non |
| Événements vers la TUI | Définition RPC `dessein` (`ctx.rpc.register`) : événements `state.changed`, `budget.updated`, `render.progress` ; méthodes `state.get`, `captures.list`. Reçus en SSE sous `rpc.dessein.<nom>`. La définition est exportée par `@dessein/plugin/rpc` ; `state.changed` porte l'état complet (`data` = contenu de `state.json`) | Non |
| Barre latérale de la TUI | Plugin TUI interne `dessein.sidebar.screens` (`dessein/packages/tui/src/feature-plugins/dessein/screens.tsx`, déclaré dans `src/plugin/builtins.ts` de notre copie) : `replace` sur l'emplacement `sidebar.content`, lit `state.get` avec le dossier de la session, puis suit `rpc.dessein.state.changed` filtré sur ce dossier. Les éléments d'OpenCode de cet emplacement (contexte, limite, MCP, todo) ne s'affichent plus ; `sidebar.footer` est gardé | Non (notre copie) |
| Captures pour le critic | L'outil de délégation n'accepte que du texte. Les outils `critique` et `code_review` du plugin créent la session enfant (`session.create` avec `parentID`), envoient le message assemblé avec les captures en pièces jointes (`PromptInput.files`), attendent la fin et valident le JSON | Non |
| Capacités des modèles | `ctx.model.list()` : `capabilities.tools`, `input` (image), `limit.context`, `cost` | Non |
| Budget | `ctx.event.subscribe` sur `session.usage.*` / `session.step.ended`, puis `ctx.session.interrupt` | Non |
| Plugin toujours chargé | Plugin interne d'id `dessein`, dans `post` avant `opencode.config.agent` (la config de l'utilisateur s'applique à nos agents) ; désactivable par `"plugins": ["-dessein"]`. Prompts et règles importés en texte (`with { type: "text" }`), donc intégrés au binaire | Oui (#7) |

## Parcours d'une demande

1. L'utilisateur écrit dans la TUI → message au serveur par `@opencode/client`.
2. Le serveur ouvre le tour avec l'agent `dessein` ; le plugin assemble le contexte selon `PROMPTS.md`.
3. Le modèle répond en streaming ; la TUI affiche texte, outils, permissions.
4. Il délègue à un sous-agent (son modèle, ses outils, ses règles) par l'outil de délégation, sauf critic et reviewer, appelés par les outils `critique` et `code_review`.
5. Les outils Dessein appellent les services et écrivent dans `dessein/`.
6. Les hooks : après chaque écriture, lint de design + scan de secrets ; violations renvoyées dans le même tour.
7. Le plugin fait avancer la machine à états, écrit `state.json` et émet `rpc.dessein.state.changed` ; la TUI se met à jour.
8. Deux PASS (critic + reviewer) → écran validé. Sinon, les problèmes repartent à l'agent concerné.

## Pipeline d'un projet

Brief (1 question) → **Direction (porte 1, validée par l'utilisateur)** → tokens → écrans (`SCREENS.md` par ux-architect, contrôle `spec`) → **écran pilote (porte 2)** → boucle par écran : build → rendu (375, 768, 1440 px) → critique design + relecture du code → score → verdict. 2 tours maximum par écran.

## Rendu des écrans

- **Serveur de dev du projet** : possédé par le plugin. Config `dev` de `dessein.json` (`command`, `url`, `readyPath`) ; à défaut, déduite (script `dev`, framework détecté, port libre) puis écrite dans `dessein.json`. Démarré au premier `render` (passe par les permissions), gardé pendant la session, arrêté avec elle ; journal dans `dessein/reports/dev-server.log`. Le service `audit` ne reçoit qu'une URL.
- **États** : contrat `?dessein-state=<nom>` (développement seulement, noms de `SCREENS.md`) ; la page pose `data-dessein-ready` sur `<html>` quand l'état est prêt ; le rendu attend ce signal et les polices, avec délai maximal (sinon capture `timeout`). Chargement et erreur sont des états figés, pas un réseau ralenti. `prefers-reduced-motion` émulé, sauf pour `MOTN-05`. Contrat et helper Next / Vite dans `templates/STATES.md`.
- **Navigateur** : `playwright-core` ; chromium-headless-shell à la version figée par `playwright-core`, téléchargé au premier `render` ou par `dessein browser install`, après confirmation. Chrome système proposé en alternative. Sans navigateur : mode « No browser ». Repli si Playwright ne tourne pas sous Bun compilé : le service `audit` dans un sous-processus Node.

## Services

- **tokens** : W3C Design Tokens (lecture, validation), contraste WCAG, export `tokens.css` + thème Tailwind v4. Outils `palette_check`, `tokens_export`.
  - Erreurs : `{ path, message }`, `path` = chemin pointé du token (`color.text`), `""` pour le fichier. Types : les 13 du format W3C ; couleurs en hex ou objet sRGB.
  - `palette_check` : paires `{ foreground, background, use }` (`use` : `body` 4,5:1, `large` et `component` 3:1) → `{ pass, pairs: [{ ratio, required, pass }] }`. Ratio arrondi à 2 décimales, verdict sur le ratio exact. Autorisé pour l'art-director par une règle ajoutée après ses restrictions.
  - `tokens_export` écrit `dessein/tokens.css` (`:root`, un nom par chemin : `color.textMuted` → `--color-text-muted`, alias gardés en `var()`) et `dessein/tokens.tailwind.css` (`@theme`, valeurs résolues, variables dans les espaces de noms de Tailwind : `--color-*`, `--spacing-*` pour le groupe `space`, `--radius-*`, `--font-*`, `--shadow-*`, `--ease-*`...). Les tokens sans espace de noms (durées, bordures) ne sont que dans `tokens.css`. Les deux fichiers portent un en-tête « généré, ne pas modifier ».
- **lint** : moteur maison. `oxc-parser` (JS/TS/JSX), `postcss` (CSS), compilateur de Tailwind v4 pour traduire chaque classe en déclarations ; règles = fonctions pures sur un modèle « déclarations de style + éléments », une règle par identifiant (`slop T05`, `craft COMP-04`). Adaptateur ESLint plus tard.
- **audit** : `render`, `measure`, `a11y_audit` (axe-core + parcours clavier) ; `perf_audit` en v1.
- **review** : `run_checks`, `verify_package`, comptage des `TODO(content)`. Chaque contrôle vaut `pass`, `fail` ou `not_run`. Contrôles du projet (format, lint, types, tests, build) : `not_run` = `fail`. Scanners : outil installé s'il existe, sinon repli intégré (secrets : gitleaks ou nos expressions régulières ; dépendances : osv-scanner ou l'API OSV sur le lockfile ; analyse statique : Semgrep ou nos règles AST). Repli utilisé → ajouté à `degraded`. Aucun binaire de scanner téléchargé automatiquement.
- **guidance** : instantané de Modern Web Guidance intégré au binaire (version et licence dans `NOTICE`), régénéré à chaque publication ; aucune requête au moment de l'exécution.

## Contrôle qualité

- **Portes binaires** : G1 plancher d'accessibilité (`craft-floor` Floor: yes), G2 tokens (aucune valeur littérale hors liste blanche), G3 code (`reviewer` PASS), G4 interdits absolus (`slop-tells` ⛔).
- **Grille** (0–4 par axe) : hiérarchie 35, états 25, originalité 25, retenue 15. États = min(note du critic, 4 − états manquants), plancher 0. PASS si score ≥ 75, hiérarchie ≥ 3, états ≥ 3, aucun axe < 2, et veto « fait par IA ? » non déclenché.
- **Marqueurs** : cités par identifiant (`slop T05`) par le critic comme par le lint, puis fusionnés pour l'axe originalité.
- **Verdicts** : PASS, REVISE, ESCALATE, UNVERIFIED (non rendu ou rapport manquant), SELF-PASS (sans sous-agents indépendants, provisoire).
- **Priorité en cas de conflit** : sécurité et accessibilité > exigences explicites de l'utilisateur > UX > qualité du code > direction visuelle.

## Mémoire du projet : `dessein/`

`BRIEF.md`, `DESIGN.md` (décisions, noms de tokens, aucune valeur), `tokens.json` (toutes les valeurs, format W3C, seule source), `DECISIONS.md` (journal, ajout seulement), `SCREENS.md`, `state.json` (écrit par le plugin seul), `captures/` et `reports/` (non versionnés). Config à la racine : `dessein.json`. Modèles et schémas : `templates/`.

## Modèles

Un modèle par agent. Préréglages Gratuit, Équilibré (payant pour direction et critique, gratuit ailleurs), Maximum. Un préréglage est une **règle de sélection** sur le catalogue (par exemple : gratuit, statut actif, outils, vision pour le critic, contexte ≥ 128k), résolue au premier lancement puis figée dans `dessein.json`. Aucun identifiant de modèle codé en dur. Premier lancement : Gratuit proposé si aucun identifiant de fournisseur payant n'est détecté, Équilibré sinon.

Capacités lues dans le catalogue (`capabilities.tools`, `input`, `limit.context`), sans sonder les modèles. Modèle absent du catalogue : sans vision, capacités déclarables dans `dessein.json` (`agents.<id>.capabilities`). Sans appel d'outils : refusé au démarrage pour tous les agents sauf le critic. Critic sans vision : mesures seules, UNVERIFIED. Contexte < 64k : sections `Condensed`.

## Coût

Estimé (à mesurer au benchmark) : ~0,85 $ par écran et par tour tout en Sonnet 5.5 avec cache, ~3 $ sans cache ; les règles pèsent ~22 % du coût. Leviers : cache (ordre fixe des couches), modèle par agent, tri des règles par tâche (`PROMPTS.md` §5), plafond `budget.maxCost`.

## Suivre OpenCode

Version figée ; modifications du cœur seulement si un plugin ne peut pas faire la même chose, listées dans `PATCHES.md`. Fusion du tag (pas de rebase), une fois par mois ou pour un correctif de sécurité, par `bun run merge:upstream <tag>` (`dessein/packages/ci/src/merge.ts`, déjà utilisé pour v2.4.2) ; correctifs de la TUI reportés à la main depuis `git diff` de `packages/tui` ; puis tests de contrat → tests → benchmark → publication. Procédure complète dans `PATCHES.md`.

## Tests de Dessein

- **Contrat** (`dessein/packages/contract-tests`) : hôte `@opencode/sdk` dans le processus, avec notre plugin, une base en mémoire, un dossier de projet temporaire et un modèle simulé. Vérifie en phase 1 : agent par défaut et agents absents, retour des agents d'OpenCode sans notre plugin, sous-agents et permissions tirées des fichiers de prompt, ordre et contenu des couches du prompt par agent (sections `Condensed` sur un modèle à 32k), contenu intégré au binaire, défauts de config, `palette_check`, `tokens_export`, `screen_status` et l'événement RPC, aucune requête qui quitte la machine au démarrage et pendant un premier tour hormis le catalogue (les sondes de modèles locaux sur la boucle locale sont tolérées, voir plus haut). `Bench.start({ files })` écrit des fichiers dans le projet avant sa première ouverture (les instructions comme `AGENTS.md` sont lues à l'activation, sans surveillance de fichiers dans le banc).
  - **Modèle simulé (choix de la tâche 1.8)** : un faux fournisseur compatible OpenAI (paquet `@opencode/ai/providers/openai-compatible`, `baseURL` en `.invalid`), répondu par l'option `fetch` de l'hôte, sans socket ni port. Les tours sont scriptés (texte, appels d'outils) et chaque requête reçue est gardée en entier (parties système, messages, outils). L'agent caché `title` reçoit son propre modèle, qui répond un titre fixe hors script.
  - **Pourquoi pas `@opencode/simulation`** : il est fait pour piloter la TUI depuis un processus extérieur (manifeste `OPENCODE_DRIVE`, serveur de contrôle WebSocket sur 127.0.0.1) et remplace tout le client HTTP du serveur, ce qui masquerait les requêtes que le test « aucune requête au démarrage » doit voir. Le faux fournisseur ne passe que par des options publiques de l'hôte (`fetch`, `config.content`, `models.fetch`) et par le format de requête d'OpenAI, stable d'une version à l'autre ; la même fonction `fetch` refuse et note toute autre requête sortante.
  - **Typage** : le paquet compile les sources d'OpenCode qu'il importe ; son `tsconfig.json` garde `strict` mais désactive `exactOptionalPropertyTypes` et `noUncheckedIndexedAccess` (comme OpenCode), sans quoi le code d'OpenCode ne passe pas. Même réglage pour `@dessein/plugin`, qui importe `@opencode/plugin`.
  - **Activation** : un emplacement froid active ses plugins en arrière-plan, et les lectures comme `agent.list` ne l'attendent pas. `Bench.start` attend donc que l'inventaire des plugins (`plugin.list`) soit rempli.
- **Binaire** (`dessein/packages/binary-test`) : le binaire compilé, en boîte noire, sous un `HOME` temporaire : nom `dessein` sans exécutable `opencode`, `--version`, `dessein service start|status` et le fichier d'enregistrement sous `$XDG_STATE_HOME/dessein/`. Les tests des patches dans les paquets d'OpenCode sont listés dans `dessein/packages/ci/src/patch-tests.ts`.
- **Services** : `tokens` (fixtures valides et invalides, ratios connus, instantanés des exports, compilation du thème par Tailwind v4) ; à venir : lint (exemples qui doivent déclencher / ne pas déclencher chaque règle), audit (pages à défauts connus), review (projets à failles connues).
- **Plugin** (phase 2) : impossible de valider un écran sans deux PASS ; pièces jointes de la session du critic.
- **TUI** : la suite de tests de la copie, plus des stories rendues en texte (`testRender` d'OpenTUI) : la barre latérale des écrans (`test/feature-plugins/dessein-screens.test.tsx`) et l'accueil (`test/fixture/home-frame.ts`, réutilisé par `check:branding`).
- **Bout en bout** avec un modèle simulé.
- **Benchmark** : 5 briefs (2 operate, 2 persuade, 1 read) × 2 modèles (un gratuit figé, Sonnet 5.5) × 2 systèmes (Dessein, OpenCode `build`). Contrôles automatiques, coût par écran, notation humaine à l'aveugle. Le résultat de référence sert de plancher : une régression bloque la publication.

## CI

GitHub Actions. À chaque PR : install, typecheck (nos paquets en strict + paquets du cœur patchés), oxlint, `bun test` de nos paquets, tests de contrat, build Linux x64. PR de fusion d'upstream : en plus, la suite de tests d'OpenCode sur les paquets gardés. Hebdomadaire : benchmark (à partir du MVP). `bun run ci` lance les mêmes étapes en local.

`bun run ci` lance `dessein/packages/ci` : un plan ordonné (install `--frozen-lockfile`, typecheck de nos paquets, typecheck des paquets du cœur cités dans `PATCHES.md`, oxlint, build pour la plateforme de la machine (Linux x64 sur GitHub, Windows x64 sur le poste de développement ; les tests trouvent le binaire par `hostBinary`, `dessein/packages/ci/src/binary.ts`), `bun run test:dessein` qui lance le script `test` de chaque paquet de `dessein/packages/` depuis son dossier (dont `tui`, `contract-tests` et `binary-test`), tests de patches listés dans `dessein/packages/ci/src/patch-tests.ts`, puis `check:branding`), arrêté au premier échec. `bun run check:branding` (`dessein/packages/ci/src/branding.ts`) lance le binaire construit : `--version`, `--help` et l'aide de chaque sous-commande (trouvées par les sections SUBCOMMANDS), plus un rendu texte de l'accueil (`dessein/packages/tui/script/home-frame.ts`) ; il échoue sur toute ligne qui nomme OpenCode ou dessine son logo, sauf « OpenCode Zen » et la version de base dans `--version`. `.github/workflows/ci.yml` l'appelle sur chaque PR ; `.github/workflows/upstream-merge.yml` lance en plus `bun run test:opencode` sur les PR des branches `upstream-*`. Les deux workflows sont validés avec `actionlint`.

## Distribution

Binaire par système (Bun compile), Linux x64/arm64 et macOS arm64/x64 ; Windows plus tard. À la fin du MVP : GitHub Release, paquet npm `dessein` (enveloppe + paquets de plateforme), tap Homebrew `dessein-dev/tap`. Organisation GitHub `dessein-dev` ; scope npm `@dessein` pour nos paquets si obtenu. Version : semver `0.x` propre, `dessein --version` affiche aussi la version d'OpenCode. Premier lancement : choix du préréglage ; navigateur téléchargé au premier rendu. `dessein doctor` vérifie terminal (dont l'affichage d'images), navigateur, scanners, modèles, et signale la requête au catalogue.

## Roadmap

1. **Fondations** (terminée le 28 novembre 2026) : fork (base v2.4.1, fusion de v2.4.2 en répétition), nettoyage, renommage, défauts, plugin interne avec les agents, copie de la TUI lancée par le CLI, événement RPC affiché, service `tokens` complet et ses deux outils de bout en bout, tests de contrat, CI. Détail et critères de fin : `docs/PLAN.md`.
2. **MVP** : agents dessein, art-director, ux-architect, ui-builder, critic, reviewer ; services lint, audit (sans perf), review, guidance ; machine à états, score, budget ; TUI : Session (barre latérale du pipeline), Direction (porte 1), Écrans (captures affichées dans le terminal, porte 2) ; identité de la TUI (3 pistes, choix de l'utilisateur) ; 3 directions ; Next.js (App Router) et React + Vite, Tailwind v4, TypeScript ; produits neufs, front sur données locales typées ; benchmark de référence ; première publication.
3. **v1** : backend ; mode produit existant ; perf_audit (et sa place dans la définition du terminé) ; Tailwind v3, CSS Modules, Vue, Svelte ; React Native et Flutter via le web ; Windows.
4. **Plus tard** : SwiftUI et Compose, `moodboard`, `type_pair`, adaptateur ESLint du lint, mémoire de goût, directions communautaires.

## Décisions prises

Nom Dessein (commande `dessein`) · licence MIT · fork complet d'OpenCode, TUI partie de la sienne · TUI seule · tous les modèles · toutes les stacks à terme (web d'abord) · 3 directions au MVP : chaleureux artisanal, éditorial suisse, brutaliste contemporain · open source, aucune donnée sur l'utilisateur envoyée par défaut. Liste complète et numérotée (Q1–Q37) dans `docs/PLAN.md`.

Tranché pendant la phase 1 (questions alors ouvertes) :
- **Modèle simulé des tests de contrat** : faux fournisseur compatible OpenAI répondu par l'option `fetch` de l'hôte, pas `@opencode/simulation` (voir « Tests de Dessein »).
- **Couches 2 et 3 du prompt** : hook `context` sur v2.4.1, champ `instructions` de l'agent depuis la fusion de v2.4.2 (décision de l'utilisateur du 27 novembre 2026).
- **Température** : posée par le hook `context`, car OpenCode n'envoie pas le `request.body` d'un agent.
- **Sondes des modèles locaux et notifications vers téléphone** : gardées ; elles ne font rien sortir de la machine par défaut.
- **TUI dans le CLI** : le CLI dépend seulement de `@dessein/tui` ; les deux TUI ne peuvent pas être chargées ensemble.
- **Barre latérale** : remplace `sidebar.content` par l'état des écrans ; le vrai design vient en phase 2.

## Questions ouvertes

Les décisions de produit en attente (rapport de plantage, produits OpenCode Go et Console, thèmes d'OpenCode, noms « opencode » restants) sont listées dans `docs/PLAN.md`, « Décisions en attente ».

- Disponibilité du scope npm `@dessein` (à vérifier par l'utilisateur avec `npm org create dessein`).
- Création de l'organisation GitHub `dessein-dev` (action de l'utilisateur).
- Protocoles d'images réellement gérés par `<image protocol="auto">` d'OpenTUI (kitty, sixel, iTerm2, repli) : à vérifier en phase 2.
- Playwright sous Bun compilé : à vérifier en phase 2, repli Node prévu.
