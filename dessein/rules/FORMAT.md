# Format of rule files

Every file in `rules/` follows this format, so that each rule can be checked, cited in a report and tested. One exception: `slop-tells.md` is a set of tables (ID, pattern, surfaces, detect, pass), because its entries are patterns to detect, not rules to follow. A rule that cannot be checked is advice: it goes in a prompt, not here.

## A rule

```markdown
### TYPE-03 · Line length
Body text runs 45–75 characters per line.
- **Check:** measure — computed `max-width` / font size of body paragraphs; pass if 45–75ch.
- **Applies to:** read, operate, persuade · **Floor:** no
- **Pass:** `max-width: 65ch` on article paragraphs
- **Fail:** body paragraphs spanning a 1440px container
```

| Field | Content |
| --- | --- |
| ID | `PREFIX-NN`, stable forever. A removed rule leaves its ID unused. |
| Title | 2–5 words. |
| Statement | One imperative sentence. |
| Check | Who verifies it (`spec`: the main agent reading `SCREENS.md` before any build; `lint`, `measure`, `a11y_audit`, `render`, `perf_audit`, `critic`, `reviewer`, `run_checks`, end-to-end tests) and the exact criterion or threshold. |
| Applies to | Surface modes (persuade, operate, read, experience) and/or stacks. Omitted = everywhere. |
| Floor | `yes` if no request can lower it. |
| Pass / Fail | The smallest example of each: code, a value, or a one-line description of what a capture shows. |

Reports cite rules by ID (`craft TYPE-03`), so the builder knows exactly what to fix and the tests know exactly what to cover.

## Prefixes

| File | Prefixes |
| --- | --- |
| `craft-floor.md` | `SURF` surfaces · `TYPE` typography · `COLR` colour · `LAYT` layout · `COMP` components · `INTR` interaction · `STAT` states · `FORM` forms · `MOTN` motion · `COPY` copy · `PERF` performance |
| `slop-tells.md` | `C` colour · `T` type · `L` layout · `K` components · `M` motion · `W` words |
| `ux-principles.md` | `FLOW` · `LAW` · `HEUR` · `LOAD` · `PATN` |
| `code-quality.md` | `PRIN` · `STRC` · `NAME` · `TYPS` · `STATE` · `ERRS` · `DEPS` · `DOCS` · `TEST` · `GIT` · `DONE` |
| `security.md` | `A01`…`A10` (OWASP Top 10:2025) · `SECR` · `AGNT` |
| `shipping.md` | `BUDG` performance budgets · `SEO` · `I18N` · `PRIV` · `OPS` · `LIC` |

Prefixes are unique within a file; reports always cite the file too (`craft STAT-01`, `code STATE-02`).

## Each file also carries

- A one-line scope at the top: what it covers, who reads it, what checks it.
- A `Condensed` section at the end: the IDs and statements only, for models with a small context.
- Its sources at the end, in our own words.
