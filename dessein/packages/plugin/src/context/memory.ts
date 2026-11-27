import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import type { AgentID } from "../content"

/** The project memory folder, at the project root (ARCHITECTURE.md, "Mémoire du projet"). */
export const FOLDER = "dessein"

/**
 * Layer 4 per agent (PROMPTS.md §3): the files of the project's `dessein/` folder it receives, in this order, and
 * whether it receives the project's `AGENTS.md`. `"all"` is every file at the top of `dessein/` (`captures/` and
 * `reports/` are folders, so they are left out).
 *
 * Until the delegation message names the screen (phase 2), "the screen's entry of `SCREENS.md`" is the whole file.
 * The art-director's inventory of an existing product waits for v1 (Q33); `tokens.css` is the exported theme.
 */
export const memoryUses: Readonly<Record<AgentID, { readonly files: readonly string[] | "all"; readonly agentsMd: boolean }>> =
  {
    dessein: { files: "all", agentsMd: true },
    "art-director": { files: ["BRIEF.md", "DECISIONS.md"], agentsMd: false },
    "ux-architect": { files: ["BRIEF.md", "DESIGN.md", "DECISIONS.md"], agentsMd: false },
    "ui-builder": { files: ["DESIGN.md", "tokens.css", "SCREENS.md", "DECISIONS.md"], agentsMd: true },
    critic: { files: ["BRIEF.md", "DESIGN.md", "DECISIONS.md", "SCREENS.md"], agentsMd: false },
    reviewer: { files: ["SCREENS.md", "DECISIONS.md"], agentsMd: true },
  }

const missing = (error: unknown) =>
  error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "ENOTDIR")

/** Contents of a file, or undefined when it does not exist yet (a new project has no memory). */
async function read(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, "utf8")
  } catch (error) {
    if (missing(error)) return undefined
    throw error
  }
}

async function names(folder: string, files: readonly string[] | "all"): Promise<readonly string[]> {
  if (files !== "all") return files
  try {
    const entries = await readdir(folder, { withFileTypes: true })
    return entries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort()
  } catch (error) {
    if (missing(error)) return []
    throw error
  }
}

/**
 * Layer 4 of an agent's context: each memory file that exists, wrapped with its project path. The project's
 * `AGENTS.md` is not read here: OpenCode's own instructions already carry it (see `withoutProjectInstructions`).
 */
export async function projectMemory(directory: string, agent: AgentID): Promise<string | undefined> {
  const folder = path.join(directory, FOLDER)
  const files = await names(folder, memoryUses[agent].files)
  const parts: string[] = []
  for (const name of files) {
    const text = await read(path.join(folder, name))
    if (text !== undefined) parts.push(`<project-memory path="${FOLDER}/${name}">\n${text.trim()}\n</project-memory>`)
  }
  if (parts.length === 0) return undefined
  return ["# Project memory", "The project's `dessein/` files, as they are now.", ...parts].join("\n\n")
}

/** OpenCode's instruction source for discovered instruction files: the project's (and the user's) `AGENTS.md`. */
const INSTRUCTION_FILES = "core/instructions"

type Rendered = { readonly key: string; readonly text: string }
type Part = { type: "text"; text: string; metadata?: Record<string, unknown> }

const isRendered = (value: unknown): value is Rendered =>
  typeof value === "object" &&
  value !== null &&
  "key" in value &&
  typeof value.key === "string" &&
  "text" in value &&
  typeof value.text === "string"

/** The rendered sources of OpenCode's instructions part (`metadata.experimental.instructions`, experimental). */
function sources(part: Part): readonly Rendered[] | undefined {
  const experimental = part.metadata?.["experimental"]
  if (typeof experimental !== "object" || experimental === null || !("instructions" in experimental)) return undefined
  const list = experimental.instructions
  return Array.isArray(list) && list.every(isRendered) ? list : undefined
}

/**
 * Removes the instruction files (`AGENTS.md`) from OpenCode's instructions part, for agents that must not receive
 * them, and keeps its other sources (date, environment, skills) in their order. OpenCode joins sources with a blank
 * line (`packages/core/src/instructions/index.ts`), so the text is rebuilt the same way.
 */
export function withoutProjectInstructions(system: Part[]): void {
  const index = system.findIndex((part) => sources(part) !== undefined)
  const part = system[index]
  const found = part && sources(part)
  if (!part || !found?.some((source) => source.key === INSTRUCTION_FILES)) return
  const kept = found.filter((source) => source.key !== INSTRUCTION_FILES)
  if (kept.length === 0) {
    system.splice(index, 1)
    return
  }
  system[index] = {
    ...part,
    text: kept.map((source) => source.text).join("\n\n"),
    metadata: { ...part.metadata, experimental: { instructions: kept } },
  }
}
