# CLAUDE.md — Dessein

Talk to the user in French. Code, identifiers, commit messages and prompt files in English.

## What this repo is

Dessein is an open-source terminal coding agent, a full fork of OpenCode, that builds complete products whose interface is designed, accessible and usable, not generic. We keep OpenCode's engine (server, agent loop, providers, tools, sessions), start from its TUI and make it ours, and an internal plugin carries all the design logic.

Read before any work: `docs/PLAN.md` (decisions and current tasks), `docs/ARCHITECTURE.md` (architecture), then `PROMPTS.md` (what each agent receives, in which order).

## Where things are

| Path | Content | State |
| --- | --- | --- |
| `agents/` | The 7 agent prompts (product content, not instructions for you) | Written |
| `rules/` | 6 rule files, 228 rules + 47 tells, format in `rules/FORMAT.md` | Written |
| `directions/` | Starting art directions; `_template.md` is the format | 3 directions to write |
| `templates/` | Documents copied into user projects + JSON schemas | Written |
| OpenCode's code (`packages/*` at the fork root) | The fork, pinned tag in `PATCHES.md` | Not created yet (task 1.1) |
| `packages/tui` | Our TUI: a copy of OpenCode's TUI, made ours | Skeleton, replaced by the copy (task 1.16) |
| `packages/plugin` | `@dessein/plugin` | Skeleton (`state/schema.ts`, `score/grid.ts` real) |
| `packages/audit`, `lint`, `tokens`, `guidance`, `review` | Services, JSON in / JSON out | Skeletons (`tokens/contrast.ts`, `lint/whitelist.ts` real) |
| `evals/` | Benchmark | Skeleton |

Files under `agents/`, `rules/`, `directions/` and `templates/` are the product's content: they are read by Dessein's agents at runtime. Edit them only when the task is about them, and keep `rules/` in the format of `rules/FORMAT.md` (stable IDs, never reuse a removed ID).

## How we build Dessein itself

We hold our own code to the rules we ship:
- `rules/code-quality.md` and `rules/security.md` apply to this repository. Floor rules are never lowered.
- TypeScript strict (`tsconfig.base.json`), Bun, workspaces under `packages/`. No `any`, no suppressed errors, no skipped tests.
- Services stay independent of OpenCode and of the TUI.
- **Never modify OpenCode's code (anything outside `dessein/`) unless the change is listed in `PATCHES.md` first**, with its reason. Prefer the plugin API (server and TUI). `dessein/packages/tui` is our code and is not a patch.
- Every new dependency: verify it exists on the official registry and is the real project before installing; justify it in one line.
- Tests come with the code: unit tests for logic, fixtures for lint and audit rules (one that must trigger, one that must not).
- Small commits with conventional messages.

## Working with the user

- The user decides product questions. Before a decision that is costly to reverse (fork layout, public API shapes, file formats), ask.
- When something in `docs/ARCHITECTURE.md` turns out to be wrong or impossible (for example a plugin API limitation), say so, propose the alternative, and update the doc once agreed.
- Keep `docs/ARCHITECTURE.md`, `PATCHES.md` and `PROMPTS.md` current when decisions change.

## Current phase

Roadmap phase 1, **Foundations**: tasks 1.1 to 1.20 in `docs/PLAN.md`, in order, each with its verifiable done criterion.

## Agent skills

### Issue tracker

Local markdown files under `.scratch/<feature>/` at the repository root (GitHub Issues once `dessein-dev` exists). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), written as a `Status:` line in each ticket. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context, under `dessein/` (`dessein/GLOSSARY.md`, `dessein/docs/adr/`); OpenCode's code keeps upstream vocabulary. See `docs/agents/domain.md`.
