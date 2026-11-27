import { agents, type AgentID } from "../content"

export type Mode = "primary" | "subagent"

/** An agent file of `dessein/agents/`: its frontmatter, then its prompt. */
export interface AgentFile {
  readonly id: AgentID
  readonly description: string
  readonly mode: Mode
  readonly temperature: number | undefined
  /** The prompt sent to the model: the file without its frontmatter. */
  readonly prompt: string
}

const FRONTMATTER = /^---\n([\s\S]*?)\n---\n/

/** Reads the frontmatter fields Dessein uses. Agent files are our own content, so a malformed one is a build bug. */
export function parse(id: AgentID, text: string): AgentFile {
  const match = FRONTMATTER.exec(text)
  if (!match?.[1]) throw new Error(`agents/${id}.md has no frontmatter`)
  const fields = new Map<string, string>()
  for (const line of match[1].split("\n")) {
    const field = /^([a-z]+):\s*(.*)$/.exec(line)
    if (field?.[1] && field[2] !== undefined) fields.set(field[1], field[2].trim())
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
    prompt: text.slice(match[0].length).trim(),
  }
}

export const files: Readonly<Record<AgentID, AgentFile>> = { dessein: parse("dessein", agents.dessein) }

const isDesseinAgent = (agent: string): agent is AgentID => Object.hasOwn(files, agent)

/** The Dessein agent with this id, or undefined for OpenCode's own agents. */
export const find = (agent: string): AgentFile | undefined => (isDesseinAgent(agent) ? files[agent] : undefined)

/** The agent that answers the user's first message. */
export const defaultAgent: AgentID = "dessein"

/** OpenCode's agents that would bypass Dessein's pipeline. */
export const disabled = ["build", "plan", "general"] as const

/** OpenCode's read-only subagent, kept for inspecting existing code but not offered to the user. */
export const hidden = ["explore"] as const
