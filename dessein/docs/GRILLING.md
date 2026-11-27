# Lancer Claude Code sur Dessein

Deux messages : le premier pour être interrogé sur tout le projet, le second pour lancer le développement une fois d'accord.

## Message 1 — à coller après `/grilling`

```text
/grilling On construit Dessein : un fork d'OpenCode, agent de code en terminal orienté design. Le plan complet est dans le repo : lis d'abord CLAUDE.md, docs/ARCHITECTURE.md, PROMPTS.md, PATCHES.md, puis survole agents/, rules/ et templates/. Tout ce que tu peux trouver toi-même dans ces fichiers ou dans le code d'OpenCode, cherche-le au lieu de me le demander.

Interroge-moi sur tout ce qui n'est pas encore décidé ou qui te semble faux, en particulier :
1. Le fork : quel tag d'OpenCode, fork complet du dépôt ou code d'OpenCode dans packages/opencode, comment on suit les mises à jour.
2. Les limites de l'API de plugins : événements personnalisés vers la TUI, outils qui renvoient des images, comment un sous-agent reçoit des captures. Vérifie dans le code d'OpenCode avant de me demander.
3. La TUI : version d'OpenTUI, vues du MVP, identité visuelle de Dessein, affichage d'images dans le terminal.
4. Les services : comment lancer le serveur de dev du projet de l'utilisateur, comment rendre chaque état (?state=), téléchargement de Chromium, ESLint ou analyseur maison pour le lint, quels scanners pour la review.
5. Les modèles : préréglage par défaut, détection de la vision et des appels d'outils.
6. Le périmètre exact du MVP et ce que veut dire « terminé » pour la phase 1.
7. Outillage du repo : CI, tests, publication, nom disponible sur npm.
8. Tout ce que tu trouves incohérent entre ARCHITECTURE.md, PROMPTS.md, agents/ et rules/.

Pose les questions dans l'ordre des dépendances (ce qui bloque d'autres décisions en premier). Recommande une réponse à chaque question, avec ta raison. Parle-moi en français.

Quand on est d'accord sur tout, écris docs/PLAN.md : les décisions prises, puis la phase 1 découpée en tâches de moins d'une journée, chacune avec son critère de fin vérifiable. Mets à jour docs/ARCHITECTURE.md et PATCHES.md avec ce qu'on a décidé. Ne code pas encore.
```

## Message 2 — une fois PLAN.md validé

```text
PLAN.md est validé. Commence la phase 1, tâche par tâche, dans l'ordre du plan. Pour chaque tâche : code, tests, vérifie le critère de fin en le lançant pour de vrai, commit, puis coche la tâche dans PLAN.md. Respecte CLAUDE.md (règles code-quality et security, PATCHES.md avant toute modification de packages/opencode). Arrête-toi et demande-moi avant une décision coûteuse à défaire qui n'est pas dans le plan. À la fin de chaque tâche, résume-moi en 3 lignes ce qui est fait et ce qui suit.
```
