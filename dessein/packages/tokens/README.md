# @dessein/tokens

Tokens au format W3C Design Tokens : lecture et validation, contraste WCAG 2.x, export `tokens.css` et thème Tailwind v4. Indépendant d'OpenCode et de la TUI : contenu de `tokens.json` (texte ou JSON) en entrée, JSON en sortie.

- `parseTokens(source)` → `{ ok, tokens }` ou `{ ok: false, errors: [{ path, message }] }` (alias cassé, cycle, type inconnu, valeur invalide).
- `checkPalette(source, pairs)` → ratio et verdict par paire (`body`, `large`, `component`).
- `exportTokens(source)` → `{ css, theme, unmapped }`.

Tests : `bun test` dans ce dossier (fixtures dans `fixtures/`, instantanés dans `src/__snapshots__/`, compilation du thème par Tailwind v4).
