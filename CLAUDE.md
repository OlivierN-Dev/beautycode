# CLAUDE.md — Dessein

Talk to the user in French. Code, identifiers, commit messages and prompt files in English.

## What this repo is

Dessein is an open-source terminal coding agent, a full fork of OpenCode, that builds complete products whose interface is designed, accessible and usable, not generic. We keep OpenCode's engine (server, agent loop, providers, tools, sessions), start from its TUI and make it ours, and an internal plugin carries all the design logic.

The repository root is the OpenCode fork; everything Dessein owns lives under `dessein/`. Upstream's `AGENTS.md` describes OpenCode's own conventions and still applies to its code.

Read before any work: `dessein/docs/PLAN.md` (decisions and current tasks), `dessein/docs/ARCHITECTURE.md` (architecture), then `dessein/PROMPTS.md` (what each agent receives, in which order).

## Where things are

| Path | Content | State |
| --- | --- | --- |
| `dessein/agents/` | The 7 agent prompts (product content, not instructions for you) | Written |
| `dessein/rules/` | 6 rule files, 228 rules + 47 tells, format in `dessein/rules/FORMAT.md` | Written |
| `dessein/directions/` | Starting art directions; `_template.md` is the format | 3 directions to write |
| `dessein/templates/` | Documents copied into user projects + JSON schemas | Written |
| `packages/*`, `script/`, root files | OpenCode's code: the fork, pinned tag in `dessein/PATCHES.md` | Forked at v2.4.1, unused clients removed |
| `dessein/packages/tui` | Our TUI: a copy of OpenCode's TUI, made ours | Skeleton, replaced by the copy (task 1.16) |
| `dessein/packages/plugin` | `@dessein/plugin` | Skeleton (`state/schema.ts`, `score/grid.ts` real) |
| `dessein/packages/audit`, `lint`, `tokens`, `guidance`, `review` | Services, JSON in / JSON out | Skeletons (`tokens/contrast.ts`, `lint/whitelist.ts` real) |
| `dessein/evals/` | Benchmark | Skeleton |

Files under `dessein/agents/`, `dessein/rules/`, `dessein/directions/` and `dessein/templates/` are the product's content: they are read by Dessein's agents at runtime. Edit them only when the task is about them, and keep `dessein/rules/` in the format of `dessein/rules/FORMAT.md` (stable IDs, never reuse a removed ID).

## How we build Dessein itself

We hold our own code to the rules we ship:
- `dessein/rules/code-quality.md` and `dessein/rules/security.md` apply to this repository. Floor rules are never lowered.
- TypeScript strict (`dessein/tsconfig.base.json`), Bun, workspaces under `dessein/packages/` (root workspaces). Check with `bun run typecheck:dessein` and `bun run test:dessein` from the root. No `any`, no suppressed errors, no skipped tests.
- Services stay independent of OpenCode and of the TUI.
- **Never modify OpenCode's code (anything outside `dessein/`) unless the change is listed in `dessein/PATCHES.md` first**, with its reason. Prefer the plugin API (server and TUI). `dessein/packages/tui` is our code and is not a patch.
- Every new dependency: verify it exists on the official registry and is the real project before installing; justify it in one line.
- Tests come with the code: unit tests for logic, fixtures for lint and audit rules (one that must trigger, one that must not).
- Small commits with conventional messages.

## Working with the user

- The user decides product questions. Before a decision that is costly to reverse (fork layout, public API shapes, file formats), ask.
- When something in `dessein/docs/ARCHITECTURE.md` turns out to be wrong or impossible (for example a plugin API limitation), say so, propose the alternative, and update the doc once agreed.
- Keep `dessein/docs/ARCHITECTURE.md`, `dessein/PATCHES.md` and `dessein/PROMPTS.md` current when decisions change.

## Current phase

Roadmap phase 1, **Foundations**: tasks 1.1 to 1.20 in `dessein/docs/PLAN.md`, in order, each with its verifiable done criterion.

## Agent skills

### Issue tracker

Local markdown files under `.scratch/<feature>/` at the repository root (GitHub Issues once `dessein-dev` exists). See `dessein/docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), written as a `Status:` line in each ticket. See `dessein/docs/agents/triage-labels.md`.

### Domain docs

Single-context, under `dessein/` (`dessein/GLOSSARY.md`, `dessein/docs/adr/`); OpenCode's code keeps upstream vocabulary. See `dessein/docs/agents/domain.md`.
