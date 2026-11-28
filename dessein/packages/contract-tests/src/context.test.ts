import { readFile } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "bun:test"
import { Bench, Script } from "./index"

/** Splits `text` at each marker, which must appear in this order; returns the text from each marker to the next. */
function layers(text: string, markers: readonly string[]) {
  const starts = markers.map((marker) => text.indexOf(marker))
  starts.forEach((start, index) => {
    if (start === -1) throw new Error(`Missing layer: ${markers[index]}`)
    if (start < (starts[index - 1] ?? 0)) throw new Error(`Out of order: ${markers[index]}`)
  })
  return starts.map((start, index) => text.slice(start, starts[index + 1]))
}

const MEMORY = ["BRIEF.md", "DESIGN.md", "SCREENS.md", "DECISIONS.md", "tokens.css"] as const
const INSTRUCTIONS = "Project instructions marker: use pnpm."

/** A project with every memory file of PROMPTS.md §3 and an `AGENTS.md`, each carrying a marker. */
const project = {
  ...Object.fromEntries(MEMORY.map((name) => [`dessein/${name}`, `memory marker ${name}\n`])),
  "AGENTS.md": `${INSTRUCTIONS}\n`,
}

/** Runs one turn as `agent` and returns the system text the model received (one message on this wire format). */
async function systemFor(bench: Bench.Bench, agent: string) {
  bench.model.enqueue(Script.text("Done"))
  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.opencode.sessions.switchAgent({ sessionID: session.id, agent })
  await bench.prompt(session.id, "Go")
  const request = bench.model.requests.at(-1)
  if (!request) throw new Error(`No request reached the model for ${agent}`)
  return request.system.join("\n\n")
}

const BASE = "You are an AI agent running in"

/** For each subagent: the first line of its prompt, its rule files' headings in PROMPTS.md §3 order, its memory files. */
const expected = {
  "art-director": {
    prompt: "You are the art director of Dessein.",
    rules: ["# Craft floor (TYPE, COLR)\n", "# Craft floor (condensed)\n"],
    memory: ["BRIEF.md", "DECISIONS.md"],
  },
  "ux-architect": {
    prompt: "You are the UX architect of Dessein.",
    rules: ["# UX principles\n", "# Security (A06)\n", "# Craft floor (SURF-01)\n"],
    memory: ["BRIEF.md", "DESIGN.md", "DECISIONS.md"],
  },
  "ui-builder": {
    prompt: "You are the UI engineer of Dessein.",
    rules: ["# Craft floor\n", "# Code quality\n", "# Security\n"],
    memory: ["DESIGN.md", "tokens.css", "SCREENS.md", "DECISIONS.md"],
  },
  critic: {
    prompt: "You are the design critic of Dessein.",
    rules: ["# Craft floor\n", "# Slop tells\n", "# UX principles\n"],
    memory: ["BRIEF.md", "DESIGN.md", "DECISIONS.md", "SCREENS.md"],
  },
  reviewer: {
    prompt: "You are the code reviewer of Dessein.",
    rules: ["# Code quality\n", "# Security\n", "# Shipping\n"],
    memory: ["SCREENS.md", "DECISIONS.md"],
  },
} as const

test("each subagent receives base prompt, OpenCode's instructions, agent prompt, rules, then project memory", async () => {
  await using bench = await Bench.start({ files: project })

  for (const [agent, layer] of Object.entries(expected)) {
    const system = await systemFor(bench, agent)
    const memory = layer.memory.map((name) => `memory marker ${name}`)
    layers(system, [BASE, "<env>", layer.prompt, ...layer.rules, "# Project memory", ...memory])
    expect(system, agent).toStartWith(BASE)
    // A file not listed for the agent never reaches it.
    for (const name of MEMORY)
      if (!(layer.memory as readonly string[]).includes(name)) expect(system, agent).not.toContain(`memory marker ${name}`)
  }
}, 60_000)

test("builders never see the slop tells; the critic never sees AGENTS.md; builders and the reviewer do", async () => {
  await using bench = await Bench.start({ files: project })
  const marker = INSTRUCTIONS

  const builder = await systemFor(bench, "ui-builder")
  expect(builder).not.toContain("# Slop tells")
  expect(builder).toContain(marker)

  const critic = await systemFor(bench, "critic")
  expect(critic).toContain("# Slop tells\n")
  expect(critic).not.toContain(marker)
  // OpenCode's other instructions (environment, date) stay.
  expect(critic).toContain("<env>")

  for (const agent of ["art-director", "ux-architect"]) expect(await systemFor(bench, agent), agent).not.toContain(marker)
  expect(await systemFor(bench, "reviewer")).toContain(marker)
}, 60_000)

const AGENTS = path.join(import.meta.dir, "../../../agents")
const TITLES = ["Craft floor", "Slop tells", "UX principles", "Code quality", "Security", "Shipping"]

/** The `Condensed` sections each agent receives on a small model (PROMPTS.md §3, sized in §4). */
const condensedFor = {
  dessein: ["UX principles", "Shipping", "Craft floor", "Security"],
  "dessein-plan": ["UX principles", "Shipping", "Craft floor", "Security"],
  "art-director": ["Craft floor"],
  "ux-architect": ["UX principles", "Security"],
  "ui-builder": ["Craft floor", "Code quality", "Security"],
  critic: ["Craft floor", "Slop tells", "UX principles"],
  reviewer: ["Code quality", "Security", "Shipping"],
} as const

test("on a 32k-token model each agent receives its whole prompt and only Condensed rule sections", async () => {
  await using bench = await Bench.start({ files: project, scripted: { limit: { context: 32_000 } } })

  for (const [agent, titles] of Object.entries(condensedFor)) {
    const system = await systemFor(bench, agent)
    const file = (await readFile(path.join(AGENTS, `${agent}.md`), "utf8")).replaceAll("\r\n", "\n")
    expect(system, agent).toContain(file.replace(/^---\n[\s\S]*?\n---\n/, "").trim())
    for (const title of TITLES) {
      const listed = (titles as readonly string[]).includes(title)
      expect(system.includes(`# ${title} (condensed)\n`), `${agent}: ${title}`).toBe(listed)
      // Neither the complete file nor an excerpt of it.
      expect(system, agent).not.toContain(`# ${title}\n`)
      expect(system.split(`# ${title} (`).length - 1, `${agent}: ${title}`).toBe(listed ? 1 : 0)
    }
    expect(system, agent).not.toMatch(/^### [A-Z0-9]+-\d+ ·/m)
  }
}, 60_000)
