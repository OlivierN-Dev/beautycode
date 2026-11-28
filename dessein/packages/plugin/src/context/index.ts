import type { AgentFile } from "../agents"
import { rules, type AgentID, type RuleFile } from "../content"
import { AGENT_INSTRUCTIONS, editInstructions, type Part as SystemPart } from "./instructions"

/**
 * What an agent receives of a rule file: the whole file, its `Condensed` section, or an excerpt by rule ID prefix
 * (`TYPE` or `A06` for a `##` section, `SURF-01` for one rule).
 */
export type Part = "complete" | "condensed" | { readonly ids: readonly string[] }

/** One rule file of an agent's layer 3: its part on a large-context model, and on a small one (`undefined`: left out). */
export interface RuleUse {
  readonly file: RuleFile
  readonly large: Part
  readonly small: Part | undefined
}

/** A context window under this many tokens gets the `Condensed` sections (PROMPTS.md §4). */
export const SMALL_CONTEXT = 64_000

const complete = (file: RuleFile): RuleUse => ({ file, large: "complete", small: "condensed" })
const condensedOnly = (file: RuleFile): RuleUse => ({ file, large: "condensed", small: "condensed" })
// A small model receives only `Condensed` sections (PROMPTS.md §4): an excerpt becomes its file's condensed section,
// or is left out (`undefined`) when another rule already covers it.
const excerpt = (file: RuleFile, ids: readonly string[], small: "condensed" | undefined): RuleUse => ({
  file,
  large: { ids },
  small,
})

/** Layer 3 per agent, in the order of PROMPTS.md §3. `slop-tells` is for the critic only: builders never see it. */
export const ruleUses: Readonly<Record<AgentID, readonly RuleUse[]>> = {
  dessein: [complete("ux-principles"), complete("shipping"), condensedOnly("craft-floor"), condensedOnly("security")],
  // Plan mode shapes the brief: the full UX principles, the other files condensed.
  "dessein-plan": [
    complete("ux-principles"),
    condensedOnly("shipping"),
    condensedOnly("craft-floor"),
    condensedOnly("security"),
  ],
  // TYPE and COLR complete, the rest condensed; on a small model, only the condensed section.
  "art-director": [excerpt("craft-floor", ["TYPE", "COLR"], undefined), condensedOnly("craft-floor")],
  // On a small model: the condensed UX principles and security (the abuse cases); SURF-01 is left out (§4 sizes).
  "ux-architect": [
    complete("ux-principles"),
    excerpt("security", ["A06"], "condensed"),
    excerpt("craft-floor", ["SURF-01"], undefined),
  ],
  "ui-builder": [complete("craft-floor"), complete("code-quality"), complete("security")],
  critic: [complete("craft-floor"), complete("slop-tells"), complete("ux-principles")],
  reviewer: [complete("code-quality"), complete("security"), complete("shipping")],
}

const title = (file: RuleFile) => {
  const found = /^# (.+)$/m.exec(rules[file])?.[1]
  if (!found) throw new Error(`rules/${file}.md has no title`)
  return found
}

/** The text from the heading line at `start` to the first later line matching `stop` (FORMAT.md boundaries). */
const block = (text: string, start: number, stop: RegExp) => {
  const rest = text.slice(start)
  const body = rest.indexOf("\n")
  const end = body === -1 ? -1 : rest.slice(body).search(stop)
  return (end === -1 ? rest : rest.slice(0, body + end)).trim()
}

/** A rule file's `Condensed` section (FORMAT.md), under the file's title so the model knows where it comes from. */
export function condensed(file: RuleFile): string {
  const text = rules[file]
  const start = text.indexOf("\n## Condensed\n")
  if (start === -1) throw new Error(`rules/${file}.md has no Condensed section`)
  const body = block(text, start + 1, /^(?:---|## )/m).slice("## Condensed".length)
  return `# ${title(file)} (condensed)\n\n${body.trim()}`
}

/** The `##` section holding the rules `<prefix>-NN`, or the single rule `<prefix>-NN` itself. */
function extract(file: RuleFile, id: string): string {
  const text = rules[file]
  const rule = text.search(new RegExp(`^### ${id} ·`, "m"))
  if (/-\d+$/.test(id)) {
    if (rule === -1) throw new Error(`rules/${file}.md has no rule ${id}`)
    return block(text, rule, /^(?:---|## |### )/m)
  }
  const first = text.search(new RegExp(`^### ${id}-\\d+ ·`, "m"))
  const heading = first === -1 ? -1 : text.lastIndexOf("\n## ", first)
  if (heading === -1) throw new Error(`rules/${file}.md has no section ${id}`)
  return block(text, heading + 1, /^(?:---|## )/m)
}

/** The text of one part of a rule file. */
export function ruleText(file: RuleFile, part: Part): string {
  if (part === "complete") return rules[file].trim()
  if (part === "condensed") return condensed(file)
  return [`# ${title(file)} (${part.ids.join(", ")})`, ...part.ids.map((id) => extract(file, id))].join("\n\n")
}

/** Layers 2 and 3 of an agent's context: its whole prompt, then its rule files for the model's context size. */
export function layers(agent: AgentFile, contextTokens: number): readonly string[] {
  const small = contextTokens < SMALL_CONTEXT
  return [
    agent.prompt,
    ...ruleUses[agent.id].flatMap((use) => {
      const part = small ? use.small : use.large
      return part === undefined ? [] : [ruleText(use.file, part)]
    }),
  ]
}

const SMALL = 0
const LARGE = Number.POSITIVE_INFINITY
const text = (agent: AgentFile, contextTokens: number) => layers(agent, contextTokens).join("\n\n")

/**
 * The agent's OpenCode `instructions` field, sent exactly as written while the agent is selected, then a leave note
 * sent once when the session switches to another agent. It carries the small-context layers: OpenCode counts the
 * instructions before the context hook runs, and the complete rules would make a small model compact at once.
 * `sizeInstructions` swaps in the complete rules on a large model.
 */
export function instructions(agent: AgentFile, name: string): { selected: string; unselected: string } {
  return {
    selected: text(agent, SMALL),
    unselected: `You are no longer the ${name} agent. Stop following the prompt and the rules you were given as the ${name} agent. Keep following anything the user asked for.`,
  }
}

/**
 * On a large-context model, swaps the agent's small-context layers for the large ones in OpenCode's instructions
 * part. Instructions the user's config set for the agent instead are left as they are.
 */
export function sizeInstructions(system: SystemPart[], agent: AgentFile, contextTokens: number): void {
  if (contextTokens < SMALL_CONTEXT) return
  const small = text(agent, SMALL)
  const large = text(agent, LARGE)
  editInstructions(system, (sources) =>
    sources.map((source) =>
      source.key === AGENT_INSTRUCTIONS && source.text === small ? { key: source.key, text: large } : source,
    ),
  )
}
