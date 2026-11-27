/** One rendered source of OpenCode's instructions part, by its key (`core/instructions`, `core/agent`...). */
export type Rendered = { readonly key: string; readonly text: string }
export type Part = { type: "text"; text: string; metadata?: Record<string, unknown> }

/** OpenCode's source for discovered instruction files: the project's (and the user's) `AGENTS.md`. */
export const INSTRUCTION_FILES = "core/instructions"
/** OpenCode's source for the selected agent's `instructions` field: Dessein's layers 2 and 3. */
export const AGENT_INSTRUCTIONS = "core/agent"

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
 * Rewrites the sources of OpenCode's instructions part, in place. OpenCode joins sources with a blank line
 * (`packages/core/src/instructions/index.ts`), so the text is rebuilt the same way; a part left without sources is
 * removed. Nothing changes when the request has no instructions part or `edit` returns the same sources.
 */
export function editInstructions(system: Part[], edit: (sources: readonly Rendered[]) => readonly Rendered[]): void {
  const index = system.findIndex((part) => sources(part) !== undefined)
  const part = system[index]
  const found = part && sources(part)
  if (!part || !found) return
  const kept = edit(found)
  if (kept.length === found.length && kept.every((source, at) => source === found[at])) return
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
