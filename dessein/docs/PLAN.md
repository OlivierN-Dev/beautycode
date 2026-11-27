# Plan de Dessein

Version du 27 novembre 2026, issue de la séance de questions avec Claude Code. Les décisions ci-dessous sont prises ; les changer passe par l'utilisateur et par une mise à jour de ce fichier, de `docs/ARCHITECTURE.md` et de `PATCHES.md`.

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
- **Réseau par défaut :** vérification de mise à jour (`opencode.ai`, toutes les 10 min) et catalogue de modèles (`models.opencode.ai`). Pas de télémétrie sans `OTEL_EXPORTER_OTLP_ENDPOINT`, et pas de partage de sessions en V2.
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
- **Q13 · Forme du fork.** Fork complet d'`anomalyco/opencode`. On part de sa TUI et on la refait à notre façon. Cela remplace la décision « TUI réécrite de zéro ».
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
  - Sur v2.4.1, qui n'a pas de champ `instructions` (ajouté en v2.4.2), le prompt et les règles passent aussi par `session.hook("context")`, après le prompt de base (décision de l'utilisateur du 27 novembre 2026). Passage à `instructions` lors de la fusion de v2.4.2.
  - Ordre : base OpenCode → agent → règles → mémoire → délégation.
- **Q16 · Critic et reviewer.** Ils passent par les outils `critique` et `code_review` du plugin :
  - session enfant, message assemblé par le plugin, captures en pièces jointes ;
  - JSON validé par schéma avant le score.
- **Q17 · Événements vers la TUI.** RPC `dessein` : `state.changed`, `budget.updated`, `render.progress` ; méthodes `state.get` et `captures.list`. `state.json` reste la persistance. Le patch « événements » est abandonné.
- **Q18 · Agents.** `dessein` est l'agent par défaut via `agent.transform`. `build`, `plan` et `general` sont désactivés ; `explore` reste en sous-agent caché ; `-opencode.browser`.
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
- **Q22 · Noms.** Organisation GitHub `dessein-dev`, npm `dessein`, `@dessein/*` si le scope est obtenu, tap `dessein-dev/tap`.

## Actions de l'utilisateur

- [ ] Créer l'organisation GitHub `dessein-dev` (nécessaire pour le critère 1.17 sur GitHub ; en attendant, `bun run ci` en local).
- [ ] Tenter `npm org create dessein`, et reporter le résultat dans `ARCHITECTURE.md` (Questions ouvertes).

## Phase 1 — Fondations

**Exécution :** par les 16 tickets de `.scratch/phase-1-foundations/issues/` (tranches verticales, avec leurs blocages), qui regroupent les tâches ci-dessous ; cocher ici une tâche quand le ticket qui la couvre est fini.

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
- **Faire :** un script `dessein/script/check-branding.ts` passe sur la sortie de `dessein --help`, sur celle de chaque sous-commande `--help`, et sur un rendu de l'écran d'accueil (story ou capture texte de la TUI).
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
- **Fini quand :** une story TUI rend la barre latérale avec un état de test, et sa capture texte montre l'id de l'écran, son étape et son verdict. Après émission d'un nouvel état, la capture change. `check-branding.ts` passe toujours.

### 1.18 CI
- **Faire :** script `bun run ci` (install, typecheck, oxlint, nos tests, tests de contrat, build Linux x64, `check-branding`) et `.github/workflows/ci.yml` qui l'appelle. Workflow `upstream-merge.yml` pour les PR de fusion, avec la suite d'OpenCode.
- **Fini quand :** `bun run ci` sort en 0 en local et `actionlint` ne signale rien. Le workflow passe sur GitHub dès que l'organisation `dessein-dev` existe.

### 1.19 Répétition de la mise à jour : fusion de v2.4.2
- **Faire :** écrire le script de fusion (`bun run merge:upstream`, `dessein/packages/ci/src/merge.ts`) et l'utiliser pour fusionner `v2.4.2` sur une branche dédiée. Passer les couches 2 et 3 dans le champ `instructions` des agents. Reporter dans `dessein/packages/tui` les correctifs de `git diff v2.4.1..v2.4.2 -- packages/tui`, puis suivre la procédure de `PATCHES.md`.
- **Fini quand :** `bun run ci` passe après la fusion, `dessein --version` affiche `opencode 2.4.2`, et `PATCHES.md` est à jour (version, commits des patches, ajustements nécessaires). Les étapes ou problèmes rencontrés sont ajoutés à la procédure.

### 1.20 Documentation
- **Faire :** mettre à jour `ARCHITECTURE.md` (choix du modèle simulé, état des questions ouvertes), `PATCHES.md`, `PROMPTS.md`, `CLAUDE.md` (chemins, règle des patches, phase en cours), `README.md` et `NOTICE`.
- **Fini quand :** `grep -rn "packages/[o]pencode\|réécrite de zéro" CLAUDE.md dessein` ne trouve rien. Chaque patch de `PATCHES.md` a un statut « Fait » et un commit, et la phase 1 de ce fichier est entièrement cochée.

## Phase 2 — MVP (aperçu, à découper à la fin de la phase 1)

Directions (3) et `templates/STATES.md` · identité de la TUI (brief, 3 pistes, choix) · vérification de Playwright sous Bun compilé · `audit` (render, measure, a11y, parcours clavier) · serveur de dev du projet · `lint` (Tailwind v4, JSX, CSS) et hook après écriture · `review` (run_checks, replis, verify_package) · `guidance` (instantané) · outils `critique` et `code_review` · machine à états, `score` (dont la formule de l'axe États dans `score/grid.ts`), budget · tri des règles par tâche · préréglages et premier lancement · `dessein doctor` · vues Direction et Écrans avec images · benchmark de référence · première publication.
