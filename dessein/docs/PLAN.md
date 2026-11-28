# Plan de Dessein

Version du 27 novembre 2026, issue de la séance de questions avec Claude Code ; phase 1 terminée et cochée le 28 novembre 2026. Les décisions ci-dessous sont prises ; les changer passe par l'utilisateur et par une mise à jour de ce fichier, de `docs/ARCHITECTURE.md` et de `PATCHES.md`.

## Faits vérifiés dans le code d'OpenCode (v2.4.2)

- **Structure :** monorepo Effect d'environ 30 paquets (`core`, `server`, `protocol`, `client`, `cli`, `tui`, `plugin`, `sdk`…). Pas de sous-dossier dédié au code d'OpenCode : le fork est à la racine du dépôt. Bun 1.4.4, OpenTUI 0.9.9.
- **Plugins serveur (API V2, `{ id, setup(ctx) }`) :**
  - Déclarer agents, agent par défaut et commandes ; modifier le prompt système à chaque appel (`session.hook("context")`).
  - Hooks avant et après les outils.
  - Outils dont le résultat contient des images que le modèle reçoit nativement.
  - Événements typés vers les clients par définition RPC (`rpc.<id>.<nom>`).
  - Lecture du catalogue de modèles (capacités, contexte, coût) et suivi du coût.
- **Limites :**
  - L'outil de délégation ne transmet que du texte et tourne en arrière-plan.
  - Le champ `system` d'un agent remplace le prompt de base.
  - Un plugin ne peut pas ajouter de route HTTP, seulement des méthodes RPC.
- **Plugins TUI :** pages plein écran, panneaux, emplacements (barre latérale, pieds de page, haut de la saisie), commandes, raccourcis, événements. Un composant `<image protocol="auto">` existe déjà. L'accueil, le fil de session et la saisie restent du code du cœur. Environ 120 000 lignes.
- **`plugin-browser` :** il ne fonctionne qu'avec l'application de bureau, ce qui le rend inutilisable pour `render`.
- **Réseau par défaut :** vérification de mise à jour (`opencode.ai`, toutes les 10 min) et catalogue de modèles (`models.opencode.ai`). Pas de télémétrie sans `OTEL_EXPORTER_OTLP_ENDPOINT`, et pas de partage de sessions en V2. Depuis v2.4.2, notifications vers téléphone (`packages/core/src/push/*`) : rien n'est envoyé tant qu'aucun téléphone ne s'est enregistré par l'API du serveur, et la seule destination permise est un relais d'Anomaly (voir `ARCHITECTURE.md`, « Notifications vers téléphone »).
- **Paquets publiés :** `@opencode/{core,server,sdk,plugin,client,protocol,schema,theme,cli}` le sont sur npm. `@opencode/tui` ne l'est pas.
- **Noms :**
  - npm : `dessein` est libre ; le scope `@dessein` est invérifiable sans compte.
  - Homebrew : `dessein` est libre.
  - GitHub : le compte `Dessein` est pris (compte personnel vide), `dessein-dev` est libre.

## Décisions

### Dépôt et fork
- **Q1 / Q27 · Organisation du dépôt.**
  - `beautycode/` est la racine du fork, et tout ce qui est à nous vit sous `beautycode/dessein/`.
  - `CLAUDE.md` monte à la racine ; l'`AGENTS.md` d'upstream reste.
  - On supprime le `beautycode/dessein.json` vide (Q23).
- **Q13 · Forme du fork.** Fork complet d'`anomalyco/opencode`. On part de sa TUI et on la refait à notre façon. Cela remplace la décision de réécrire la TUI sans partir de celle d'OpenCode.
- **Q14 · Tag et suivi.**
  - Tag figé. Fusion du tag (pas de rebase), une fois par mois ou pour un correctif de sécurité.
  - Patches en commits `patch(#n): …`.
  - Tests de contrat, puis tests, puis benchmark avant toute publication.
- **Q37 · Base du fork.** On forke à **v2.4.1**, puis on fusionne **v2.4.2** pendant la phase 1, en répétition de la procédure.
- **Q24 · TUI.**
  - On copie `packages/tui` vers `dessein/packages/tui` (`@dessein/tui`), et le CLI lance la copie.
  - L'original reste intact, comme référence : on reporte ses correctifs à la main depuis `git diff`.
  - API de plugins TUI d'abord ; on n'édite la copie que pour ce qu'aucun plugin ne permet.
- **Q25 · Renommage.** Seulement ce que l'utilisateur voit :
  - le binaire `dessein`, les dossiers XDG `dessein`, `dessein.json(c)`, `.dessein/` et le daemon ;
  - les variables `DESSEIN_*`, traduites en `OPENCODE_*` au démarrage ;
  - la première ligne du prompt de base.

  Les `@opencode/*`, l'utilisateur Basic-auth et le fournisseur OpenCode Zen gardent leur nom. La compatibilité Claude est désactivée ; `AGENTS.md` est gardé.
- **Q26 · Paquets retirés.**
  - Supprimés : clients web, desktop et VS Code, services cloud, `cli-rs`, `process-daemon`, `identity`, `figma`, `data/*`, README traduits, `.github/` d'upstream.
  - Gardés : `plugin-browser` (désactivé), `ui`, `sdk`, `simulation` et `packages/tui`.
  - Build `--skip-web-ui`. `bun run merge:upstream` (`dessein/packages/ci/src/merge.ts`) garde nos suppressions lors des fusions.
- **Q27 · Plugin et versions.**
  - `@dessein/plugin` est un plugin interne.
  - Prompts, règles, directions et modèles sont intégrés au binaire.
  - Version semver `0.x` ; `dessein --version` affiche aussi la version d'OpenCode.

### Prompts et agents
- **Q15 · Prompt de base gardé.** `system` reste vide.
  - Le prompt de l'agent et les règles vont dans `instructions`, la mémoire du projet passe par `session.hook("context")`.
  - Sur v2.4.1, qui n'a pas de champ `instructions` (ajouté en v2.4.2), le prompt et les règles passent aussi par `session.hook("context")`, après le prompt de base (décision de l'utilisateur du 27 novembre 2026). Passage à `instructions` lors de la fusion de v2.4.2 (fait).
  - Ordre : base OpenCode → agent → règles → mémoire → délégation.
- **Q16 · Critic et reviewer.** Ils passent par les outils `critique` et `code_review` du plugin :
  - session enfant, message assemblé par le plugin, captures en pièces jointes ;
  - JSON validé par schéma avant le score.
- **Q17 · Événements vers la TUI.** RPC `dessein` : `state.changed`, `budget.updated`, `render.progress` ; méthodes `state.get` et `captures.list`. `state.json` reste la persistance. Le patch « événements » est abandonné.
- **Q18 · Agents.** `dessein` est l'agent par défaut via `agent.transform`. `build`, `plan` et `general` sont désactivés ; `explore` reste en sous-agent caché ; `-opencode.browser`.
  - Ajout du 28 novembre 2026 : un second agent principal, `dessein-plan`, remplace le `plan` d'OpenCode (Tab bascule entre les deux). En lecture seule : il discute du produit et lit le code, n'écrit que `dessein/BRIEF.md` et `dessein/DECISIONS.md`, sans commandes ni sous-agents. Le `plan` d'OpenCode reste désactivé : il écrit ses plans dans `~/.opencode/plan`, hors de la mémoire du projet.
- **Q2 · ux-architect** est au MVP.
- **Q31 · backend** est en v1. Au MVP, le front tourne sur des données locales typées derrière un contrat d'API.
- **Q4 · `moodboard` et `type_pair`** sont repoussés à plus tard. Les prompts sont corrigés.
- **Q33 · Produit existant** : en v1. Au MVP, `dessein` le signale et propose une nouvelle surface.

### Modèles
- **Q19 · Capacités.** Lues dans le catalogue (`capabilities.tools`, `input`, `limit.context`), sans sonder les modèles.
  - Modèle absent du catalogue : considéré sans vision, déclarable dans `dessein.json`.
  - Sans outils : refusé, sauf pour le critic.
  - Critic sans vision : UNVERIFIED.
  - Contexte inférieur à 64k : `Condensed`.
- **Q20 · Préréglages.** Ce sont des règles de sélection, résolues puis figées dans `dessein.json` au premier lancement.
  - Gratuit proposé si aucun identifiant de fournisseur payant n'est détecté, Équilibré sinon.
  - Le benchmark fige des identifiants exacts.

### Données
- **Q21 · Défauts.** `update: "disable"` (puis nos releases GitHub), `share: "disabled"`, `automations: false`. Le catalogue de modèles est gardé et documenté comme seule requête.

### Rendu et services
- **Q8 · Serveur de dev.**
  - Il appartient au plugin : config `dev` de `dessein.json`, ou déduite puis écrite.
  - Démarré au premier rendu, en passant par les permissions ; journal dans `dessein/reports/`.
  - `audit` ne reçoit qu'une URL.
- **Q9 · États.**
  - `?dessein-state=<nom>`, actif en développement seulement, plus le signal `data-dessein-ready`.
  - États figés ; mouvement réduit émulé, sauf pour `MOTN-05`.
  - Contrat et helper dans `templates/STATES.md`.
- **Q10 · Navigateur.**
  - `playwright-core` et chromium-headless-shell figé, téléchargé au premier rendu après confirmation. Chrome système en alternative.
  - À vérifier : Playwright sous Bun compilé, avec un sous-processus Node en repli.
- **Q6 · Lint.** Moteur maison : `oxc-parser`, `postcss`, et le compilateur de Tailwind v4 pour les valeurs. Règles en fonctions pures. Adaptateur ESLint plus tard.
- **Q7 · Review.** Statuts `pass`, `fail` et `not_run`.
  - Contrôles du projet : `not_run` vaut `fail`.
  - Scanners : outil installé, sinon repli intégré, ajouté à `degraded`.
  - Jamais de téléchargement de binaire.
- **Q34 · guidance.** Instantané de Modern Web Guidance intégré au binaire, sans réseau.
- **Q3 · perf_audit.** En v1. Au MVP, « not measured » ne bloque pas le « terminé ».
- **Q11 · Axe États.** `min(note du critic, 4 − états manquants)`, plancher 0.
- **Q12 · Corrections de cohérence.** Faites le 27 novembre 2026, sauf `tokens.json` de la TUI, que remplace la copie de la TUI.
  - `PROMPTS.md` : modèles « Écrit ».
  - `craft SURF-01` : contrôle `spec`.
  - Critic : marqueurs par ID.
  - `maxUnjustifiedTells` retiré.
  - `FORMAT.md` : tableau réparé et exception de `slop-tells` documentée.

### TUI
- **Q28 · Vues du MVP.**
  - Session : la copie, avec une barre latérale « pipeline des écrans + budget ».
  - Direction : porte 1.
  - Écrans : captures **affichées dans le terminal dès le MVP**, avec repli par chemin et ouverture externe ; porte 2.
  - Les autres routes squelettes sont supprimées.
- **Q28 · Identité.** Notre méthode appliquée à Dessein : brief, 3 pistes, choix de l'utilisateur, puis thème JSON clair et sombre, logo en caractères et voix. En phase 2 : elle ne bloque pas la phase 1.

### Périmètre
- **Q5 · Phase 1.** Fork, nettoyage, renommage, défauts, plugin interne et agents, copie de la TUI, événement RPC affiché, `tokens` complet avec ses deux outils de bout en bout, tests de contrat, CI. `lint`, `audit` et l'identité vont en phase 2.
- **Q32 · Stacks du MVP.** Next.js (App Router) et React + Vite, Tailwind v4, TypeScript. Toute autre stack passe en mode dégradé (G2 UNVERIFIED).
- **Q35 · Directions.** Les 3 directions sont rédigées au début de la phase 2, puis relues par l'utilisateur. Chaque « Its own cliché » contient au moins 3 marqueurs vérifiables sur une capture.
- **Q36 · Benchmark de référence (fin du MVP).** 5 briefs × 2 modèles × 2 systèmes (Dessein, puis OpenCode avec `build`), soit 20 sessions. Contrôles automatiques, coût, notation à l'aveugle par l'utilisateur. Une régression bloque la publication.

### Outillage et publication
- **Q29 · CI.**
  - À chaque PR : typecheck, oxlint, nos tests, tests de contrat (hôte `@opencode/sdk` dans le processus, modèle simulé) et build Linux.
  - Sur une fusion d'upstream : en plus, la suite d'OpenCode.
  - Hebdomadaire : le benchmark.
  - `bun run ci` reproduit les mêmes étapes en local.
- **Q30 · Publication.** Rien en phase 1. À la fin du MVP : GitHub Release, npm `dessein` et le tap Homebrew. Linux x64/arm64 et macOS arm64/x64 ; Windows plus tard.
- **Mises à jour avant la première version** (décidé le 28 novembre 2026). `dessein upgrade` / `update` est coupé jusqu'à la première version publiée : il refuse avec un message clair (pas encore de canal de mise à jour pour Dessein), sort en erreur et ne fait aucune requête ; le canal d'OpenCode installerait OpenCode (patch #14). Le canal de Dessein arrive avec Q30.
- **Q22 · Noms.** Organisation GitHub `dessein-dev`, npm `dessein`, `@dessein/*` si le scope est obtenu, tap `dessein-dev/tap`.

## Actions de l'utilisateur

- [ ] Créer l'organisation GitHub `dessein-dev` (nécessaire pour le critère 1.17 sur GitHub ; en attendant, `bun run ci` en local).
- [ ] Tenter `npm org create dessein`, et reporter le résultat dans `ARCHITECTURE.md` (Questions ouvertes).

## Décisions en attente

Questions de produit relevées pendant la phase 1, à trancher par l'utilisateur (aucune ne bloque la phase 2) :

- **Rapport de plantage.** L'écran de plantage de la TUI (`dessein/packages/tui/src/component/error-component.tsx`) ouvre une issue sur `github.com/anomalyco/opencode`, avec les textes « OpenCode crash screen » et « The OpenCode TUI crashed ». Il faut un suivi de Dessein (après la création de `dessein-dev`), ou retirer le lien.
- **OpenCode Go, OpenCode Console et le monogramme « O ».** Produits d'OpenCode, comme Zen : limites d'usage, offre Go, `/connect`, « Upgrade to OpenCode Go » dans la session, monogramme `go` de l'écran de démarrage `mini` et de la mise à jour (`src/logo.ts`). Les cacher, ou les autoriser comme « OpenCode Zen ».
- **Thèmes d'OpenCode dans le sélecteur.** `opencode` et `opencode-classic` (et l'alias `opencode2`) restent proposés à côté de `dessein` ; les tests de la TUI utilisent `opencode-classic`. Les garder, les renommer ou les retirer.
- **Noms « opencode » restants, invisibles dans l'aide et l'accueil** (hors du champ de `check:branding`) :
  - CLI : nom de commande `opencode` quand on lance depuis les sources (`OPENCODE_CLI_NAME`, `packages/cli/src/commands/commands.ts`) ; agent utilisateur HTTP `opencode/...` ; build Node (`build-node.ts`, `opencode2-node`) et `nix/` ; script racine `dev:live` qui appelle `opencode service`.
  - Dossiers : `~/.opencode/plan` (agent `plan`, désactivé), `~/.opencode/bin` (installeur), fichier d'identifiant de projet `.git/opencode`.
  - Textes pour le modèle : `packages/schema/src/config/flag.ts`, `packages/core/src/plugin/skill/{opencode,report}.md`, `initialize.txt` (cite `opencode.json`), `dessein/packages/tui/src/util/error-details.ts` (« this OpenCode component »).
  - TUI : `APP = "opencode"` (`src/context/program-status.ts`), `clientInfo.name` de l'éditeur, libellé de fournisseur de `src/util/tool-display.ts`, stories (`OPENCODE_STORY` seulement).
  - Notifications vers téléphone : titre par défaut « OpenCode » quand la session n'a pas de titre (`packages/core/src/push/watcher.ts`).
  - Gardé volontairement : l'utilisateur Basic-auth `opencode`.
  - Non vérifié par `check:branding` : la sortie des sous-commandes (`dessein models`, `stats`, erreurs), les écrans de session et les dialogues.

## Phase 1 — Fondations

**Exécution :** par les 16 tickets de `.scratch/phase-1-foundations/issues/` (tranches verticales, avec leurs blocages), qui regroupent les tâches ci-dessous ; cocher ici une tâche quand le ticket qui la couvre est fini.

**État (28 novembre 2026) :** toutes les tâches sont faites ; `bun run ci` sort en 0 sur `master`.

- [x] 1.1 Fork à v2.4.1 : remote `upstream`, commit `05c30b7d46` (`chore: add dessein content`) sur `v2.4.1`.
- [x] 1.2 Clients retirés : ni `electron` ni `@opencode/app` dans `node_modules`, 5 410 fichiers sous `packages/`, binaire construit par `bun run ci`.
- [x] 1.3 `dessein/` dans le monorepo : `typecheck:dessein` et `test:dessein` passent (étapes de `bun run ci`), aucune mention de l'ancienne disposition.
- [x] 1.4 Dossiers et config : `packages/core/test/app-home.test.ts`.
- [x] 1.5 Binaire, daemon, version : `dessein/packages/binary-test` (`--version` affiche `0.1.0 (opencode 2.4.2)` depuis la fusion, `service start|status`, enregistrement sous `$XDG_STATE_HOME/dessein/`).
- [x] 1.6 Variables, prompt, défauts : `packages/cli/test/dessein-env.test.ts`, `contract-tests/src/defaults.test.ts`, `base-prompt.test.ts`.
- [x] 1.7 Marque : `bun run check:branding` (`dessein/packages/ci/src/branding.ts`, et non `dessein/script/check-branding.ts`) ; `branding.test.ts` le fait sortir en 1 sur une aide qui dit « opencode ».
- [x] 1.8 Banc de contrat : `contract-tests/src/bench.test.ts` ; choix du modèle simulé dans `ARCHITECTURE.md`.
- [x] 1.9 Aucune requête : `contract-tests/src/network.test.ts`. La vérification de mise à jour est faite par le CLI, pas par l'hôte : réactiver `update` fait échouer `defaults.test.ts` et `packages/cli/test/dessein-update-policy.test.ts`.
- [x] 1.10 Plugin et agents : `contract-tests/src/agents.test.ts`, `subagents.test.ts`.
- [x] 1.11 Prompt : `contract-tests/src/context.test.ts`, `agents.test.ts`.
- [x] 1.12 `tokens`, lecture et contraste : `dessein/packages/tokens/src/{parse,contrast,palette}.test.ts`.
- [x] 1.13 `tokens`, export : `export.test.ts` (instantanés), `tailwind-compile.test.ts` (`bg-surface`).
- [x] 1.14 Outils : `contract-tests/src/tokens.test.ts`.
- [x] 1.15 RPC et `state.json` : `contract-tests/src/screen-status.test.ts`.
- [x] 1.16 Copie de la TUI : `packages/cli/test/dessein-tui.test.ts`, suite de `dessein/packages/tui` dans `test:dessein`.
- [x] 1.17 Barre latérale et thème : `dessein/packages/tui/test/feature-plugins/dessein-screens.test.tsx`, `check:branding` sur le rendu de l'accueil.
- [x] 1.18 CI : `bun run ci` sort en 0, workflows validés par `actionlint` 1.7.12. Leur passage sur GitHub attend l'organisation `dessein-dev`.
- [x] 1.19 Fusion de v2.4.2 : `bun run merge:upstream`, `dessein --version` = `0.1.0 (opencode 2.4.2)`, `packages/tui` identique à v2.4.2, procédure de `PATCHES.md` complétée.
- [x] 1.20 Documentation : ce fichier, `ARCHITECTURE.md`, `PATCHES.md` (chaque patch « Fait », commits vérifiés), `PROMPTS.md`, `CLAUDE.md`, `README.md`, `NOTICE`.

Chaque tâche tient en moins d'une journée et se termine par un commit. Les critères de fin se vérifient en lançant une commande ou un test. Les numéros de patch renvoient à `PATCHES.md`. L'ordre est l'ordre d'exécution.

### 1.1 Initialiser le fork à v2.4.1
- **Faire :**
  - `git init` dans `beautycode/`, remote `upstream` vers `https://github.com/anomalyco/opencode`.
  - Branche `main` créée depuis `v2.4.1`.
  - Commit de `dessein/` par-dessus (`chore: add dessein content`).
- **Fini quand :** `git describe --tags HEAD~1` affiche `v2.4.1`, `git status` est propre et `git remote -v` montre `upstream`.

### 1.2 Retirer les clients et réduire le build (patches #9 en partie, #10)
- **Faire :** supprimer les dossiers listés au patch #10, mettre à jour les workspaces du `package.json` racine, et passer `--skip-web-ui` par défaut dans le build du CLI.
- **Fini quand :**
  - `bun install` réussit, et `node_modules` ne contient ni `electron` ni `@opencode/app` ;
  - `bun run --cwd packages/cli script/build.ts --single` produit un binaire qui démarre (`--version`) ;
  - `find packages -type f | wc -l` est inférieur à 6 000.

### 1.3 Ranger `dessein/` dans le monorepo (patch #9)
- **Faire :**
  - Ajouter `dessein/packages/*` aux workspaces et monter `CLAUDE.md` à la racine.
  - Supprimer `dessein/package.json` et les squelettes `opencode` et `sdk` de `dessein/packages/`.
  - Relier les `tsconfig` de nos paquets à `dessein/tsconfig.base.json`.
  - `LICENSE` racine : copyright d'OpenCode et le nôtre. `NOTICE` : chemin de licence corrigé.
- **Fini quand :** `bun run typecheck:dessein` passe, `bun run test:dessein` (le script `test` de chaque paquet de `dessein/packages/`, lancé depuis son dossier : le `bunfig.toml` racine interdit les tests depuis la racine, et la TUI a son propre `bunfig.toml`) s'exécute sans erreur, et `grep -r "packages/[o]pencode" dessein CLAUDE.md` ne trouve rien.

### 1.4 Renommer dossiers et config (patches #1, #2)
- **Faire :** `const app = "dessein"` ; `dessein.json(c)`, `.dessein/` et les dossiers système. Ajouter un test du cœur avec un `HOME` temporaire.
- **Fini quand :** le test passe et vérifie que :
  - les dossiers créés sont `…/dessein` ;
  - un `dessein.json` est lu, alors qu'un `opencode.json` posé à côté est ignoré ;
  - un agent placé dans `.dessein/agents/` est chargé.

### 1.5 Renommer binaire, daemon et version (patch #3)
- **Faire :** binaire `dessein` (sans `opencode2`), daemon `dessein serve --service`, et `dessein --version` au format `0.1.0 (opencode 2.4.1)`.
- **Fini quand :** le binaire construit pour Linux x64 affiche cette version. `dessein service start` puis `dessein service status` répondent, et le fichier d'enregistrement est sous `$XDG_STATE_HOME/dessein/`.

### 1.6 Variables, prompt de base, défauts (patches #4, #5, #6)
- **Faire :**
  - Couche de traduction `DESSEIN_*` → `OPENCODE_*` au démarrage, et ligne 1 de `system.txt`.
  - Défauts `update: "disable"`, `share: "disabled"`, `automations: false`, compatibilité Claude désactivée, `-opencode.browser`.
  - Indiquer dans `PATCHES.md` le fichier exact du patch #6.
- **Fini quand :** des tests unitaires vérifient que :
  - `DESSEIN_DISABLE_AUTOUPDATE=1` est vu comme `OPENCODE_DISABLE_AUTOUPDATE` ;
  - une `OPENCODE_X` déjà définie n'est pas écrasée ;
  - la config résolue sans fichier contient les cinq défauts.

### 1.7 Vérifier l'absence de « opencode » visible
- **Faire :** un script (fait : `dessein/packages/ci/src/branding.ts`, lancé par `bun run check:branding`) passe sur la sortie de `dessein --help`, sur celle de chaque sous-commande `--help`, et sur un rendu de l'écran d'accueil (story ou capture texte de la TUI).
- **Fini quand :** le script sort en 0 et n'autorise que « OpenCode Zen » et la mention de la base dans `--version`. Un test volontairement cassé, avec « opencode » ajouté à l'aide, le fait sortir en 1.

### 1.8 Banc de tests de contrat et modèle simulé
- **Faire :**
  - Paquet `dessein/packages/contract-tests`. Choisir entre `@opencode/simulation` et un faux serveur compatible OpenAI (réponses scriptées, appels d'outils) ; noter le choix et sa raison dans `ARCHITECTURE.md`.
  - Hôte `@opencode/sdk` dans le processus, avec base de données temporaire.
- **Fini quand :** un test crée une session, envoie un message et reçoit la réponse scriptée, sans clé d'API, en moins de 10 s.

### 1.9 Test « aucune requête au démarrage »
- **Faire :** dans le banc, remplacer `fetch` (option `fetch` de l'hôte, plus une surveillance de `globalThis.fetch`) et démarrer l'hôte avec la config par défaut.
- **Fini quand :** le test passe. La seule requête observée est le catalogue de modèles, et le test échoue si l'on réactive `update: "notify"`.

### 1.10 Plugin interne et agents (patch #7)
- **Faire :**
  - `@dessein/plugin` déclaré dans `internal.ts`.
  - Les fichiers `agents/*.md` et `rules/*.md` sont importés en texte (intégrés au build).
  - Le plugin enregistre `dessein` (agent par défaut), `art-director`, `ux-architect`, `ui-builder`, `critic` et `reviewer`. `backend` est désactivé.
  - `build`, `plan` et `general` sont désactivés, `explore` est caché. Le frontmatter (mode, température, outils) est traduit en champs V2 (`permissions` ; la température passe par `options.temperature` du hook `context`, car v2.4.1 n'envoie pas le `request.body` d'un agent).
- **Fini quand :** un test de contrat liste les agents et vérifie trois choses :
  - les 6 agents sont présents avec leur mode ;
  - `build`, `plan` et `general` sont absents ;
  - l'agent par défaut est `dessein`, et les permissions du critic interdisent écriture, édition et bash.

### 1.11 Assemblage du prompt
- **Faire :**
  - `instructions` (sur v2.4.1 : le hook `context`, voir Q15) = prompt de l'agent + règles de `PROMPTS.md` §3 (complètes, ou `Condensed` si le contexte du modèle est inférieur à 64k).
  - `session.hook("context")` ajoute la mémoire du projet et `AGENTS.md` selon §3. Le tri par tâche (§5) attend la phase 2.
- **Fini quand :** un test de contrat capture la requête envoyée au modèle simulé et vérifie trois choses :
  - l'ordre est : base OpenCode, agent, règles, mémoire ;
  - `ui-builder` ne reçoit jamais `slop-tells.md`, et `critic` ne reçoit pas `AGENTS.md` ;
  - un modèle déclaré à 32k reçoit les sections `Condensed`.

### 1.12 Service `tokens` : lecture, validation, contraste
- **Faire :**
  - Analyser et valider `tokens.json` au format W3C Design Tokens : types, alias, cycles.
  - Calculer le contraste WCAG à partir de `contrast.ts`.
  - Le résultat est du JSON, avec des erreurs qui citent le chemin du token.
- **Fini quand :** `bun test dessein/packages/tokens` passe, avec des fixtures valides et invalides (alias cassé, cycle, type inconnu) et des ratios connus, par exemple `#777777` sur blanc = 4,48 : échoue à AA pour le texte normal.

### 1.13 Service `tokens` : export
- **Faire :** générer `tokens.css` (propriétés CSS personnalisées, noms stables) et un thème Tailwind v4 (`@theme`) depuis `tokens.json`.
- **Fini quand :** des tests d'instantané passent, et le compilateur de Tailwind v4 compile une feuille qui importe le thème généré et utilise une classe issue d'un token (`bg-surface`), en produisant la bonne variable.

### 1.14 Outils `palette_check` et `tokens_export` de bout en bout
- **Faire :** les deux outils dans le plugin, branchés sur le service. `palette_check` est autorisé pour l'art-director, qui n'a pas bash.
- **Fini quand :** un test de contrat fait appeler les deux outils au modèle simulé dans un projet temporaire :
  - `palette_check` renvoie un ratio et un verdict par paire ;
  - `tokens_export` écrit `tokens.css` et le thème.

### 1.15 RPC `dessein` et `state.json`
- **Faire :**
  - Définition RPC (`state.changed`, `budget.updated`, `render.progress` ; `state.get`, `captures.list`).
  - Outil `screen_status`, qui valide contre `templates/state.schema.json`, écrit `dessein/state.json` et émet `state.changed`.
- **Fini quand :** un test de contrat abonné au flux d'événements reçoit `rpc.dessein.state.changed`, avec l'état attendu, après un appel de `screen_status` par le modèle simulé. Un état invalide est refusé avec une erreur et n'est pas écrit.

### 1.16 Copie de la TUI lancée par le CLI (patch #8)
- **Faire :** copier `packages/tui` (v2.4.1) vers `dessein/packages/tui` (`@dessein/tui`), remplacer le squelette existant, et brancher le CLI dessus.
- **Fini quand :** `bun run dev` ouvre la TUI copiée. Un test du CLI vérifie qu'il importe `@dessein/tui`. Les tests de la TUI copiée passent.

### 1.17 Barre latérale provisoire et thème `dessein`
- **Faire :**
  - Plugin TUI interne : il remplace `sidebar.content` par l'état des écrans, lu par `state.get` puis mis à jour par `rpc.dessein.state.changed`.
  - Thème `dessein` par défaut (copie renommée du thème OpenCode), et textes de l'accueil renommés.
- **Fini quand :** une story TUI rend la barre latérale avec un état de test, et sa capture texte montre l'id de l'écran, son étape et son verdict. Après émission d'un nouvel état, la capture change. `bun run check:branding` passe toujours.

### 1.18 CI
- **Faire :** script `bun run ci` (install, typecheck, oxlint, nos tests, tests de contrat, build Linux x64, `check:branding`) et `.github/workflows/ci.yml` qui l'appelle. Workflow `upstream-merge.yml` pour les PR de fusion, avec la suite d'OpenCode.
- **Fini quand :** `bun run ci` sort en 0 en local et `actionlint` ne signale rien. Le workflow passe sur GitHub dès que l'organisation `dessein-dev` existe.

### 1.19 Répétition de la mise à jour : fusion de v2.4.2
- **Faire :** écrire le script de fusion (`bun run merge:upstream`, `dessein/packages/ci/src/merge.ts`) et l'utiliser pour fusionner `v2.4.2` sur une branche dédiée. Passer les couches 2 et 3 dans le champ `instructions` des agents. Reporter dans `dessein/packages/tui` les correctifs de `git diff v2.4.1..v2.4.2 -- packages/tui`, puis suivre la procédure de `PATCHES.md`.
- **Fini quand :** `bun run ci` passe après la fusion, `dessein --version` affiche `opencode 2.4.2`, et `PATCHES.md` est à jour (version, commits des patches, ajustements nécessaires). Les étapes ou problèmes rencontrés sont ajoutés à la procédure.

### 1.20 Documentation
- **Faire :** mettre à jour `ARCHITECTURE.md` (choix du modèle simulé, état des questions ouvertes), `PATCHES.md`, `PROMPTS.md`, `CLAUDE.md` (chemins, règle des patches, phase en cours), `README.md` et `NOTICE`.
- **Fini quand :** `grep -rn --exclude-dir=node_modules --exclude-dir=test "packages/[o]pencode\|réécrite [d]e zéro" CLAUDE.md dessein` ne trouve rien (les tests de la TUI copiée gardent des données d'upstream qui citent l'ancien dossier d'OpenCode). Chaque patch de `PATCHES.md` a un statut « Fait » et un commit, et la phase 1 de ce fichier est entièrement cochée.

## Phase 2 — MVP

**Découpage** validé le 28 novembre 2026. Ordre des blocs : préalables, contenu, socle de rendu (le risque technique principal, levé tôt), `audit`, `lint`, `review` et `guidance`, orchestration, expérience, identité, puis benchmark et publication. Mêmes règles qu'en phase 1 : une tâche tient en moins d'une journée, se termine par un commit, et ses critères de fin se vérifient par une commande ou un test. Les tickets de `.scratch/phase-2-mvp/` sont créés bloc par bloc, au moment de l'attaquer.

- [ ] 2.1 `bun run ci` vert sous Windows
- [x] 2.2 Agent `dessein-plan` (Q18)
- [ ] 2.3 Direction « chaleureux artisanal »
- [ ] 2.4 Direction « éditorial suisse »
- [ ] 2.5 Direction « brutaliste contemporain »
- [ ] 2.6 `templates/STATES.md` et helper Next / Vite
- [ ] 2.7 Playwright sous Bun compilé
- [ ] 2.8 Installation du navigateur
- [ ] 2.9 Serveur de dev du projet
- [ ] 2.10 `audit` : rendu
- [ ] 2.11 `audit` : mesures
- [ ] 2.12 `audit` : accessibilité et parcours clavier
- [ ] 2.13 Outils `render`, `measure`, `a11y_audit` de bout en bout
- [ ] 2.14 `lint` : modèle de style
- [ ] 2.15 `lint` : porte G2 (valeurs littérales)
- [ ] 2.16 `lint` : interdits et règles du plancher vérifiables
- [ ] 2.17 Hook après écriture
- [ ] 2.18 `review` : `run_checks`
- [ ] 2.19 `review` : scanners et `verify_package`
- [ ] 2.20 `guidance` et outil `web_guidance`
- [ ] 2.21 Outils `critique` et `code_review`
- [ ] 2.22 Machine à états et portes
- [ ] 2.23 `score` et verdicts
- [ ] 2.24 Budget
- [ ] 2.25 Tri des règles par tâche
- [ ] 2.26 Préréglages et premier lancement
- [ ] 2.27 `dessein doctor`
- [ ] 2.28 Vue Direction (porte 1)
- [ ] 2.29 Vue Écrans avec images (porte 2)
- [ ] 2.30 Barre latérale : budget
- [ ] 2.31 Décisions en attente tranchées
- [ ] 2.32 Identité de la TUI
- [ ] 2.33 Benchmark de référence
- [ ] 2.34 Première publication

### 2.1 `bun run ci` vert sous Windows
- **Faire :** la machine de développement est sous Windows (la cible de publication reste Linux et macOS, Q30). Trois paquets y échouent, indépendamment du code de Dessein :
  - `dessein/packages/tui` (10 à 12 tests) : liens symboliques de dossier refusés (`EPERM` sans le mode développeur ; `test/fixture/fixture.ts:24` n'utilise pas `"junction"` sous Windows, contrairement à `plugin-source.test.ts:331`), délais de 5 s dépassés sur la sortie du shell, barre latérale du contexte ;
  - `binary-test` (3 tests) et `ci` (6 tests : `branding`, `merge-main`, `main`) : ils lancent le binaire `dessein-linux-x64` que construit `bun run ci`, ou de faux exécutables shell, que Windows ne peut pas lancer. Choisir la cible du build selon la plateforme (`dessein-windows-x64`) et écrire les faux exécutables en `.cmd` sous Windows, ou réserver ces tests à Linux et macOS, à décider.
  Ce qui relève du cœur d'OpenCode passe par `PATCHES.md`.
- **Fini quand :** `bun run ci` sort en 0 sous Windows sans le mode développeur, et toujours sous Linux.
- **État (28 novembre 2026) :** décidé : le build de `bun run ci` vise la plateforme de la machine, et les tests trouvent le binaire par `hostBinary`. Passent sous Windows : typecheck, oxlint, build, les tests de tous les paquets de `dessein/packages/` (dont `tui`, `ci`, `binary-test`), les tests de patches de `packages/cli` (patch #15). `merge:upstream` résout désormais les conflits de version dans un arbre en CRLF. Restent 3 tests de patches de `packages/core`, qui touchent le cœur :
  - `test/app-home.test.ts` : sous Windows, aucun dossier `dessein` n'est créé dans le dossier d'état temporaire ;
  - `test/config/config.test.ts` (d'upstream) : la recherche des dossiers `.claude` et `.agents` en trouve 4 au lieu de 2, sans doute le vrai dossier personnel (Windows lit `USERPROFILE`, pas `HOME`) ;
  - `test/config/config.test.ts` (d'upstream) : la racine globale par lien symbolique dépasse son délai de 3 s.
  Puis `check:branding`, qui n'a pas encore tourné sous Windows.

### 2.2 Agent `dessein-plan` (Q18) — fait
- Second agent principal, en lecture seule : `agents/dessein-plan.md`, permissions d'écriture limitées à `dessein/BRIEF.md` et `dessein/DECISIONS.md` (`writable` dans `dessein/packages/plugin/src/agents/index.ts`). Tests : `contract-tests/src/plan-agent.test.ts`.

### 2.3 à 2.5 Les trois directions (Q35)
- **Faire :** une direction par tâche, au format de `directions/_template.md` : parti pris, typographie, couleur, mise en page, mouvement, ce qu'elle n'est pas. « Its own cliché » contient au moins 3 marqueurs vérifiables sur une capture.
- **Fini quand :** le fichier suit le gabarit section par section, l'utilisateur l'a relu et validé, et `embedded-content.test.ts` passe.

### 2.6 `templates/STATES.md` et helper Next / Vite (Q9)
- **Faire :** le contrat de rendu des états (`?dessein-state=<nom>` en développement seulement, `data-dessein-ready` sur `<html>`, états figés, mouvement réduit) et un helper par stack du MVP (Next.js App Router, React + Vite), copié dans le projet par les agents.
- **Fini quand :** une page de fixture Next et une page Vite affichent chacune l'état demandé et posent le signal (test du helper), et le fichier est embarqué (`templates` de `content.ts`).

### 2.7 Playwright sous Bun compilé (Q10)
- **Faire :** vérifier que `playwright-core` lance chromium-headless-shell et capture une page depuis le binaire compilé. Sinon, mettre en place le repli : le service `audit` dans un sous-processus Node.
- **Fini quand :** un test de `binary-test` produit un PNG non vide depuis le binaire construit, et `ARCHITECTURE.md` (Questions ouvertes) note le résultat.

### 2.8 Installation du navigateur
- **Faire :** chromium-headless-shell à la version figée par `playwright-core`, téléchargé au premier rendu ou par `dessein browser install`, après confirmation ; Chrome système proposé en alternative ; sans navigateur, mode « No browser ».
- **Fini quand :** des tests couvrent le refus (aucun téléchargement, mode « No browser »), Chrome système et une installation simulée. `network.test.ts` reste vert : aucune requête sans confirmation.

### 2.9 Serveur de dev du projet (Q8)
- **Faire :** config `dev` de `dessein.json` (`command`, `url`, `readyPath`), sinon déduite (script `dev`, framework, port libre) puis écrite ; démarrage au premier rendu en passant par les permissions ; arrêt avec la session ; journal `dessein/reports/dev-server.log`.
- **Fini quand :** un test de contrat démarre le serveur d'une fixture Vite, attend `readyPath`, puis l'arrête à la fermeture de la session ; un refus de permission donne un écran UNVERIFIED.

### 2.10 `audit` : rendu
- **Faire :** route, états, largeurs → un PNG par capture (état par défaut à 375, 768 et 1440, les autres à 375). Attente de `data-dessein-ready` et des polices, délai maximal (sinon capture `timeout`), `prefers-reduced-motion` émulé sauf pour `MOTN-05`.
- **Fini quand :** des tests du service sur une page de fixture vérifient les dimensions, l'attente du signal et le cas `timeout`.

### 2.11 `audit` : mesures
- **Faire :** route → polices et tailles calculées, couleurs et paires de contraste, espacements, tailles des cibles, valeurs littérales, en-têtes de réponse et cookies.
- **Fini quand :** chaque mesure a une fixture qui la déclenche et une qui ne la déclenche pas.

### 2.12 `audit` : accessibilité et parcours clavier
- **Faire :** violations axe-core (nouvelle dépendance, vérifiée sur le registre) et parcours clavier : ordre du focus, focus visible, pièges.
- **Fini quand :** des fixtures déclenchent une violation critique, un piège du focus et un focus invisible, et une page propre n'en donne aucun.

### 2.13 Outils `render`, `measure`, `a11y_audit` de bout en bout
- **Faire :** outils du plugin sur le service `audit` : captures dans `dessein/captures/`, rapports dans `dessein/reports/`, RPC `captures.list` réel ; replis de `agents/dessein.md` (« Tools and fallbacks ») quand un outil manque, et l'écran passe en `degraded`.
- **Fini quand :** un test de contrat fait appeler `render` au modèle simulé, retrouve les PNG et voit `captures.list` les annoncer.

### 2.14 `lint` : modèle de style (Q6)
- **Faire :** `oxc-parser` (JS/TS/JSX), `postcss` (CSS) et le compilateur de Tailwind v4 traduisent un projet en modèle « déclarations de style + éléments ».
- **Fini quand :** des tests d'instantanés couvrent un composant JSX avec des classes Tailwind, un fichier CSS et des valeurs arbitraires (`p-[13px]`).

### 2.15 `lint` : porte G2 (valeurs littérales)
- **Faire :** une règle pure : toute valeur littérale hors liste blanche (`lint/whitelist.ts`) et hors fichiers générés est une violation.
- **Fini quand :** fixtures qui doivent déclencher et qui ne doivent pas déclencher (valeurs de la liste blanche, `tokens.css` généré).

### 2.16 `lint` : interdits et règles du plancher vérifiables
- **Faire :** une règle par identifiant (`slop T05`, `craft COMP-04`) pour les marqueurs ⛔ de `slop-tells.md` et les règles du plancher vérifiables dans le code.
- **Fini quand :** chaque règle a ses deux fixtures, et son identifiant existe dans `rules/`.

### 2.17 Hook après écriture
- **Faire :** après chaque écriture d'un fichier du front, lint de design et scan de secrets ; violations renvoyées dans le même tour.
- **Fini quand :** un test de contrat fait écrire au modèle simulé une valeur littérale, puis un secret, et voit chaque violation dans le résultat de l'outil.

### 2.18 `review` : `run_checks` (Q7)
- **Faire :** format, lint, types, tests et build du projet (`pass`, `fail`, `not_run` ; `not_run` vaut `fail`) et comptage des `TODO(content)`.
- **Fini quand :** des fixtures de projets couvrent un contrôle qui passe, un qui échoue et un script absent.

### 2.19 `review` : scanners et `verify_package`
- **Faire :** secrets (gitleaks, sinon nos expressions régulières), dépendances (osv-scanner, sinon l'API OSV sur le lockfile, après confirmation), analyse statique (Semgrep, sinon nos règles AST). Un repli utilisé est ajouté à `degraded` ; aucun binaire téléchargé. `verify_package` : existence, dépôt, propriétaire, téléchargements, âge.
- **Fini quand :** chaque repli a son test, et `verify_package` refuse un paquet inexistant sans rien installer.

### 2.20 `guidance` et outil `web_guidance` (Q34)
- **Faire :** instantané de Modern Web Guidance intégré au binaire (version et licence dans `NOTICE`) ; outil `web_guidance` pour `dessein` et `ui-builder`.
- **Fini quand :** l'outil répond sans réseau (`network.test.ts`), et le build régénère l'instantané.

### 2.21 Outils `critique` et `code_review`
- **Faire :** couche 5 de `critic` et `reviewer` (`PROMPTS.md`) : une session indépendante, captures et rapports en pièces jointes, réponse JSON validée par un schéma. Repli SELF-PASS quand les sous-agents manquent.
- **Fini quand :** un test de contrat vérifie que la session du critic ne reçoit ni le code ni l'historique de la session principale, et qu'un JSON invalide est refusé.

### 2.22 Machine à états et portes
- **Faire :** transitions valides de `screen_status` (spec → build → render → review → done, 2 tours au plus), portes 1 (direction) et 2 (pilote) attendues avant la suite.
- **Fini quand :** les transitions invalides sont refusées (tests unitaires), et un test de contrat bloque le build tant que la porte 1 n'est pas approuvée.

### 2.23 `score` et verdicts (Q11)
- **Faire :** portes G1 à G4 depuis les rapports (rapport manquant : UNVERIFIED), grille de `score/grid.ts` avec la formule de l'axe États, verdicts et veto « fait par IA ? ».
- **Fini quand :** des tests unitaires couvrent chaque verdict, dont un rapport manquant et le veto.

### 2.24 Budget
- **Faire :** `budget.maxCost` de `dessein.json` : avertissement à 80 %, arrêt et question à la limite ; les modèles gratuits ne coûtent rien.
- **Fini quand :** un test de contrat avec un coût simulé voit l'avertissement, puis l'arrêt.

### 2.25 Tri des règles par tâche (`PROMPTS.md` §5)
- **Faire :** les sections triées par préfixe d'identifiant selon ce que la tâche touche, après les sections fixes, pour garder le préfixe en cache.
- **Fini quand :** les tests de `context.test.ts` vérifient le socle seul, puis le socle plus `craft FORM` pour un écran avec formulaire.

### 2.26 Préréglages et premier lancement (Q19, Q20)
- **Faire :** préréglages Gratuit, Équilibré et Maximum comme règles de sélection sur le catalogue, résolues puis figées dans `dessein.json` ; refus au démarrage d'un modèle sans outils (sauf pour le critic) ; critic sans vision : UNVERIFIED.
- **Fini quand :** des tests de résolution sur un catalogue figé, et un test de contrat du premier lancement qui écrit `dessein.json`.

### 2.27 `dessein doctor`
- **Faire :** une commande qui dit ce qui manque : fournisseur, navigateur, serveur de dev, scanners, capacités des modèles par agent.
- **Fini quand :** des tests de `binary-test` sur une config vide et une config complète ; `check:branding` couvre la commande.

### 2.28 Vue Direction (porte 1, Q28)
- **Faire :** une vue de la TUI qui présente la direction (phrase, 3 décisions, palette, typographie) et l'approbation de la porte 1.
- **Fini quand :** un test de rendu de la vue, et l'approbation écrit `gates.direction` par `screen_status`.

### 2.29 Vue Écrans avec images (porte 2, Q28)
- **Faire :** les captures affichées dans le terminal (`<image protocol="auto">` d'OpenTUI : kitty, sixel, iTerm2, à vérifier), avec repli par chemin et ouverture externe ; approbation de la porte 2.
- **Fini quand :** un test de rendu par protocole et par repli ; `ARCHITECTURE.md` note les protocoles vérifiés.

### 2.30 Barre latérale : budget
- **Faire :** le coût de la session et le plafond dans la barre latérale du pipeline.
- **Fini quand :** un test de rendu de la barre latérale avec et sans plafond.

### 2.31 Décisions en attente tranchées
- **Faire :** l'utilisateur tranche les points de « Décisions en attente » (rapport de plantage, OpenCode Go et Console, thèmes d'OpenCode, noms « opencode » restants) ; appliquer chaque décision.
- **Fini quand :** la liste est vide, et `check:branding` couvre ce qui a été décidé.

### 2.32 Identité de la TUI (Q28)
- **Faire :** notre méthode appliquée à Dessein : brief, 3 pistes, choix de l'utilisateur, puis thème JSON clair et sombre, logo en caractères et voix.
- **Fini quand :** l'utilisateur a choisi une piste, le thème `dessein` passe `palette_check` dans les deux modes, et les tests du thème et de l'accueil passent.

### 2.33 Benchmark de référence (Q36)
- **Faire :** `evals/` : 5 briefs × 2 modèles × 2 systèmes (Dessein, OpenCode avec `build`), contrôles automatiques, coût par écran, notation à l'aveugle par l'utilisateur.
- **Fini quand :** le résultat de référence est enregistré et sert de plancher au CI hebdomadaire.

### 2.34 Première publication (Q30)
- **Faire :** GitHub Release, npm `dessein` et le tap Homebrew ; Linux x64/arm64, macOS arm64/x64 ; canal de mise à jour de Dessein (fin du patch #14).
- **Fini quand :** `dessein upgrade` met à jour depuis la release, et une installation propre par npm et par Homebrew démarre. Demande l'organisation `dessein-dev` et le nom npm (« Actions de l'utilisateur »).
