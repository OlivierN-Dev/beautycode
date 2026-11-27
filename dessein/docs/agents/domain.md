# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

This repo is a fork of OpenCode. Only `dessein/` is ours, and it is a **single context**: the domain docs live there, not at the fork root.

- **`dessein/GLOSSARY.md`**: Dessein's vocabulary (screen, surface mode, gate, verdict, direction, token, capture…).
- **`dessein/docs/adr/`**: read ADRs that touch the area you're about to work in.
- Also read `dessein/docs/PLAN.md` (numbered decisions Q1–Q37) and `dessein/docs/ARCHITECTURE.md`; they predate the ADRs and carry the same weight.

OpenCode's own code (everything outside `dessein/`) follows upstream vocabulary and its `AGENTS.md`; do not add its terms to our glossary.

If any of these files don't exist, **proceed silently**. Don't flag their absence; don't suggest creating them upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates them lazily when terms or decisions actually get resolved.

## File structure

This repo (single context, under `dessein/`):

```
/                      ← OpenCode fork root
├── packages/          ← upstream code
└── dessein/
    ├── GLOSSARY.md
    ├── docs/adr/
    │   └── 0001-….md
    └── packages/      ← our code
```

For reference, the generic layouts:

Multi-context repo (presence of `GLOSSARY-MAP.md` at the root):

```
/
├── GLOSSARY-MAP.md
├── docs/adr/                          ← system-wide decisions
└── src/
    ├── ordering/
    │   ├── GLOSSARY.md
    │   └── docs/adr/                  ← context-specific decisions
    └── billing/
        ├── GLOSSARY.md
        └── docs/adr/
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0007 (event-sourced orders), but worth reopening because…_
