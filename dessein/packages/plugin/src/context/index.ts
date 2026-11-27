import type { AgentFile } from "../agents"
import { rules, type AgentID, type RuleFile } from "../content"

/** How much of a rule file an agent receives. */
export type RuleUse = { readonly file: RuleFile; readonly part: "complete" | "condensed" }

/** Layer 3 per agent, in the order of PROMPTS.md §3. */
export const ruleUses: Readonly<Record<AgentID, readonly RuleUse[]>> = {
  dessein: [
    { file: "ux-principles", part: "complete" },
    { file: "shipping", part: "complete" },
    { file: "craft-floor", part: "condensed" },
    { file: "security", part: "condensed" },
  ],
}

/** A rule file's `Condensed` section (FORMAT.md), under the file's title so the model knows where it comes from. */
export function condensed(file: RuleFile): string {
  const text = rules[file]
  const title = /^# (.+)$/m.exec(text)?.[1]
  const start = text.indexOf("\n## Condensed\n")
  if (!title || start === -1) throw new Error(`rules/${file}.md has no title or no Condensed section`)
  const body = text.slice(start + "\n## Condensed\n".length)
  // The section ends at the next horizontal rule (before the sources) or the next level-2 heading.
  const end = body.search(/^(?:---|## )/m)
  return `# ${title} (condensed)\n\n${(end === -1 ? body : body.slice(0, end)).trim()}`
}

const ruleText = (use: RuleUse) => (use.part === "complete" ? rules[use.file].trim() : condensed(use.file))

/** Layers 2 and 3 of an agent's context: its prompt, then its rule files. */
export const layers = (agent: AgentFile): readonly string[] => [agent.prompt, ...ruleUses[agent.id].map(ruleText)]
