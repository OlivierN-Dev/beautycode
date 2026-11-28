# Prompts de Dessein : inventaire et ordre d'assemblage

Ce fichier dit quels fichiers existent, ce que chaque agent reçoit, et dans quel ordre. Le plugin `@dessein/plugin` assemble le contexte de chaque appel en suivant ce fichier.

## 1. Inventaire

| Fichier | Rôle | État |
| --- | --- | --- |
| `agents/dessein.md` | Agent principal : directeur artistique qui code, orchestre le pipeline, portes, score, verdicts | Écrit |
| `agents/dessein-plan.md` | Second agent principal (Tab), en lecture seule : discute du produit et lit le code avant la construction ; n'écrit que `dessein/BRIEF.md` et `dessein/DECISIONS.md`, sans commandes ni sous-agents | Écrit |
| `agents/art-director.md` | Direction visuelle : 3 pistes, `DESIGN.md` et `tokens.json` | Écrit |
| `agents/ux-architect.md` | Parcours, écrans, états, cas d'abus : `SCREENS.md` | Écrit |
| `agents/ui-builder.md` | Code du front à partir des tokens | Écrit |
| `agents/backend.md` | API, données, auth, déploiement | Écrit (pas enregistré par le plugin avant la v1) |
| `agents/critic.md` | Critique des captures, jamais du code | Écrit |
| `agents/reviewer.md` | Relecture du code et vrais contrôles | Écrit |
| `rules/craft-floor.md` | 73 règles de qualité visuelle et d'interaction, dont 19 non négociables | Écrit |
| `rules/slop-tells.md` | 47 marqueurs de l'« AI look », pour la détection seulement | Écrit |
| `rules/ux-principles.md` | 38 règles : parcours, lois, heuristiques, charge mentale, patterns | Écrit |
| `rules/code-quality.md` | 40 règles de structure, types, erreurs, tests, dont 7 non négociables | Écrit |
| `rules/security.md` | 48 règles, Top 10 OWASP 2025, secrets, agent ; toutes non négociables | Écrit |
| `rules/shipping.md` | 29 règles : performance, référencement, langues, RGPD, exploitation, licences | Écrit |
| `rules/FORMAT.md` | Format des fichiers de règles. Pour les humains, jamais envoyé aux modèles | Écrit |
| `directions/_template.md` | Modèle d'un fichier de direction | Écrit |
| `directions/warm-craft.md` | Direction « chaleureux artisanal » | **À écrire** |
| `directions/swiss-editorial.md` | Direction « éditorial suisse » | **À écrire** |
| `directions/contemporary-brutalist.md` | Direction « brutaliste contemporain » | **À écrire** |
| `templates/BRIEF.md`, `DESIGN.md`, `SCREENS.md`, `DECISIONS.md` | Modèles des documents du projet, cités par les agents | Écrit |
| `templates/STATES.md` | Contrat de rendu des états (`?dessein-state=`, `data-dessein-ready`) et helper Next / Vite | **À écrire** (phase 2) |

## 2. L'ordre, pour chaque appel

Toujours du plus stable au plus changeant. Les couches 1 à 3 ne changent pas d'un appel à l'autre pour un même agent : le fournisseur les garde en cache, ce qui réduit le coût et le temps de réponse.

1. **Prompt de base d'OpenCode** pour la famille du modèle, première ligne renommée (« running in Dessein »). Gardé tel quel : il apprend au modèle à utiliser les outils.
2. **Prompt de l'agent** : `agents/<agent>.md`.
3. **Fichiers de règles de l'agent**, dans l'ordre du tableau ci-dessous. Version complète, ou section `Condensed` seule si le modèle a un petit contexte.
4. **Mémoire du projet** : les fichiers de `dessein/` utiles à cet agent, et le `AGENTS.md` du projet pour les agents qui écrivent ou relisent du code.
5. **Message de délégation** : la tâche précise, les rapports et les captures de cet appel. Pour `critic` et `reviewer`, ce message est assemblé par le plugin (outils `critique` et `code_review`), et les captures y sont des pièces jointes.

**Mécanique dans OpenCode.** Le champ `system` d'un agent remplacerait le prompt de base : on le laisse donc vide. Les couches 2 et 3 sont le champ `instructions` de l'agent (OpenCode v2.4.2) : OpenCode les envoie à la fin de ses propres instructions (projet, date, environnement), ce qui garde en cache le préfixe commun quand la session change d'agent. Le champ porte la version pour petit contexte ; le hook `session.hook("context")` la remplace par la version complète sur un modèle d'au moins 64k tokens (OpenCode compte les instructions avant le hook, et la version complète ferait compacter un petit modèle). La couche 4 est ajoutée par le même hook, qui connaît l'agent, à la fin, après les instructions d'OpenCode (environnement, date). Le `AGENTS.md` du projet reste là où OpenCode le met, dans ses instructions, qui suivent ses modifications en cours de session ; le hook l'en retire pour les agents qui ne l'ont pas dans le tableau du §3. La compatibilité Claude d'OpenCode (`.claude/`, `CLAUDE.md` de l'utilisateur) est désactivée.
6. **Message de l'utilisateur**, pour les agents principaux (`dessein`, `dessein-plan`) seulement.

Une règle d'or : un agent ne reçoit jamais un fichier qui n'est pas listé pour lui. Les agents qui construisent ne voient jamais `slop-tells.md`.

**État à la fin de la phase 1.** Les couches 1 à 4 sont assemblées par le plugin (`dessein/packages/plugin/src/context/`) et vérifiées par les tests de contrat sur la requête que reçoit le modèle simulé (`agents.test.ts`, `context.test.ts`, `base-prompt.test.ts`). Prompts et règles sont intégrés au binaire à la compilation : aucun fichier n'est lu sur le disque à l'exécution (`embedded-content.test.ts`). En attendant que le message de délégation nomme l'écran (phase 2), « l'entrée de l'écran dans `SCREENS.md` » est le fichier entier. Restent pour la phase 2 : la couche 5 de `critic` et `reviewer` (outils `critique` et `code_review`) et le tri des règles par tâche (§5).

## 3. Ce que reçoit chaque agent

| Agent | 3 · Règles | 4 · Mémoire du projet | 5 · Délégation |
| --- | --- | --- | --- |
| `dessein` | `ux-principles` (complet), `shipping` (complet), sections `Condensed` de `craft-floor` et `security` | Tous les fichiers de `dessein/`, y compris `state.json` ; `AGENTS.md` | — (il reçoit le message de l'utilisateur) |
| `dessein-plan` | `ux-principles` (complet), sections `Condensed` de `shipping`, `craft-floor` et `security` | Tous les fichiers de `dessein/`, y compris `state.json` ; `AGENTS.md` | — (il reçoit le message de l'utilisateur) |
| `art-director` | `craft-floor` sections TYPE et COLR (complètes), le reste en `Condensed` | `BRIEF.md`, `DECISIONS.md` ; l'inventaire si produit existant | Les fichiers `directions/*.md` pertinents, les références du moodboard, les échecs de contraste à corriger |
| `ux-architect` | `ux-principles` (complet), `security` section A06, `craft-floor` SURF-01 | `BRIEF.md`, `DESIGN.md`, `DECISIONS.md` | Les écarts du contrôle `spec` à corriger, avec les identifiants des règles |
| `ui-builder` | `craft-floor`, `code-quality`, `security` (complets) | `DESIGN.md`, `tokens.css` ou le thème exporté, l'entrée de l'écran dans `SCREENS.md`, `DECISIONS.md`, `AGENTS.md` | L'écran à construire, ou la liste des problèmes à corriger avec leurs identifiants |
| `backend` (v1) | `code-quality`, `security`, `shipping` (complets) | `BRIEF.md`, `SCREENS.md`, `DECISIONS.md`, `AGENTS.md` | Les contrats demandés par l'interface, ou les problèmes du `reviewer` |
| `critic` | `craft-floor`, `slop-tells`, `ux-principles` (complets) | `BRIEF.md`, `DESIGN.md`, `DECISIONS.md`, l'entrée de l'écran dans `SCREENS.md` | Les captures, les rapports de `measure`, `a11y_audit` et du lint, la liste précédente et la réponse du constructeur au tour 2 |
| `reviewer` | `code-quality`, `security`, `shipping` (complets) | `SCREENS.md`, `DECISIONS.md`, `AGENTS.md` | Le diff, les résultats de `run_checks` et de `verify_package`, la liste précédente et la réponse du constructeur au tour 2 |

## 4. Taille du contexte fixe par agent

Couches 2 et 3, en mots (environ 1,4 token par mot en anglais).

| Agent | Version complète | Avec les sections `Condensed` |
| --- | --- | --- |
| `dessein` | 8 550 mots | 4 080 |
| `dessein-plan` | 4 050 | 1 490 |
| `art-director` | 2 270 | 1 080 |
| `ux-architect` | 3 350 | 930 |
| `ui-builder` | 11 310 | 1 450 |
| `backend` | 8 660 | 990 |
| `critic` | 9 780 | 1 470 |
| `reviewer` | 8 840 | 1 170 |

Calculé sur les fichiers actuels. Les sections `Condensed` divisent le contexte fixe par 2 à 9, mais elles perdent les critères chiffrés et les exemples : la version complète reste la référence, la condensée un repli.

Le plugin choisit la version selon le contexte du modèle configuré pour l'agent : complète au-delà de 64 000 tokens, `Condensed` en dessous, et le prompt de l'agent toujours en entier. En dessous, un agent ne reçoit que des sections `Condensed` : les extraits (`art-director` TYPE et COLR, `ux-architect` A06 et SURF-01) laissent place à la section `Condensed` du fichier (`security` pour `ux-architect`) ou disparaissent quand elle est déjà envoyée ou inutile (`craft-floor` pour les deux). Un modèle absent du catalogue compte comme grand.

## 5. Tri des règles par tâche

Pour réduire le coût, le plugin n'envoie que les sections de règles utiles à la tâche. Le tri se fait par préfixe d'identifiant, à partir de ce que la tâche touche.

| Si la tâche… | Sections envoyées en plus du socle |
| --- | --- |
| contient un formulaire (`SCREENS.md`) | `craft FORM`, `ux PATN-03` |
| est un écran *persuade* ou *read* public | `shipping SEO` |
| touche l'authentification ou les sessions | `security A07`, `SECR` |
| accepte des fichiers ou des webhooks | `security A08` |
| fait des requêtes vers des URL fournies | `security A01-04` |
| touche paiements, réservations ou stocks | `security A06-04` |
| touche des données personnelles | `shipping PRIV` |
| ajoute une dépendance | `security A03`, `code DEPS` |

Le socle, toujours envoyé : les règles non négociables (`Floor: yes`) de chaque fichier de l'agent, plus les sections qui s'appliquent à toutes les tâches (`craft TYPE`, `COLR`, `LAYT`, `COMP`, `INTR`, `STAT`, `COPY` ; `code PRIN`, `STRC`, `TYPS`, `ERRS`, `TEST`, `DONE`). En cas de doute sur ce qu'une tâche touche, la section est envoyée.

Le cache impose une contrainte : le tri change le contexte d'une tâche à l'autre. Le plugin regroupe donc les écrans qui partagent le même tri, et place les sections fixes avant les sections triées, pour que le préfixe en cache reste le plus long possible.
