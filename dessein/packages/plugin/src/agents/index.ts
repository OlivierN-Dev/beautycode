import { agents, type AgentID } from "../content"

export type Mode = "primary" | "subagent"

/** One V2 permission rule. Rules are ordered: the last one matching an action wins. */
export interface PermissionRule {
  readonly action: string
  readonly resource: string
  readonly effect: "allow" | "deny"
}

/** An agent file of `dessein/agents/`: its frontmatter, then its prompt. */
export interface AgentFile {
  readonly id: AgentID
  readonly description: string
  readonly mode: Mode
  readonly temperature: number | undefined
  /** The frontmatter's `tools:` map, translated to V2 permission rules, in file order. */
  readonly permissions: readonly PermissionRule[]
  /** The prompt sent to the model: the file without its frontmatter. */
  readonly prompt: string
}

const FRONTMATTER = /^---\n([\s\S]*?)\n---\n/

/** V1 tool names used in agent files, renamed to the V2 permission actions (as `packages/core/src/v1/config/migrate.ts`). */
const ACTIONS: Readonly<Record<string, string>> = { bash: "shell", write: "edit", patch: "edit", task: "subagent" }

/** Reads the frontmatter fields Dessein uses. Agent files are our own content, so a malformed one is a build bug. */
export function parse(id: AgentID, text: string): AgentFile {
  const match = FRONTMATTER.exec(text)
  if (!match?.[1]) throw new Error(`agents/${id}.md has no frontmatter`)
  const fields = new Map<string, string>()
  const tools: [string, boolean][] = []
  let section: string | undefined
  for (const line of match[1].split("\n")) {
    const field = /^([a-z]+):\s*(.*)$/.exec(line)
    if (field?.[1] && field[2] !== undefined) {
      fields.set(field[1], field[2].trim())
      section = field[1]
      continue
    }
    const entry = /^\s+([a-z_]+):\s*(true|false)\s*$/.exec(line)
    if (section !== "tools" || !entry?.[1]) throw new Error(`agents/${id}.md: unreadable frontmatter line "${line}"`)
    tools.push([entry[1], entry[2] === "true"])
  }
  const mode = fields.get("mode")
  if (mode !== "primary" && mode !== "subagent") throw new Error(`agents/${id}.md: invalid mode "${mode}"`)
  const description = fields.get("description")
  if (!description) throw new Error(`agents/${id}.md has no description`)
  const temperature = fields.get("temperature")
  return {
    id,
    description,
    mode,
    temperature: temperature === undefined ? undefined : Number(temperature),
    permissions: tools.map(([tool, enabled]) => ({
      action: ACTIONS[tool] ?? tool,
      resource: "*",
      effect: enabled ? "allow" : "deny",
    })),
    prompt: text.slice(match[0].length).trim(),
  }
}

export const files: Readonly<Record<AgentID, AgentFile>> = {
  dessein: parse("dessein", agents.dessein),
  "dessein-plan": parse("dessein-plan", agents["dessein-plan"]),
  "art-director": parse("art-director", agents["art-director"]),
  "ux-architect": parse("ux-architect", agents["ux-architect"]),
  "ui-builder": parse("ui-builder", agents["ui-builder"]),
  critic: parse("critic", agents.critic),
  reviewer: parse("reviewer", agents.reviewer),
}

const isDesseinAgent = (agent: string): agent is AgentID => Object.hasOwn(files, agent)

/** The Dessein agent with this id, or undefined for OpenCode's own agents. */
export const find = (agent: string): AgentFile | undefined => (isDesseinAgent(agent) ? files[agent] : undefined)

/** The agent that answers the user's first message. */
export const defaultAgent: AgentID = "dessein"

/**
 * Project files an agent may still write when its prompt file turns edits off. Each is allowed after the agent's own
 * rules (the last matching rule wins); a resource is the path relative to the session's directory.
 */
export const writable: Readonly<Partial<Record<AgentID, readonly string[]>>> = {
  "dessein-plan": ["dessein/BRIEF.md", "dessein/DECISIONS.md"],
}

/** OpenCode's agents that would bypass Dessein's pipeline. */
export const disabled = ["build", "plan", "general"] as const

/** OpenCode's read-only subagent, kept for inspecting existing code but not offered to the user. */
export const hidden = ["explore"] as const
