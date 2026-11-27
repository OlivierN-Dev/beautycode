import { expect, test } from "bun:test"
import { Bench, Script } from "./index"

const listAgents = async (bench: Bench.Bench) =>
  (await bench.opencode.agent.list({ location: { directory: bench.directory } })).data

/** Splits `text` at each marker, which must appear in this order; returns the text from each marker to the next. */
function layers(text: string, markers: readonly string[]) {
  const starts = markers.map((marker) => text.indexOf(marker))
  starts.forEach((start, index) => {
    if (start === -1) throw new Error(`Missing layer: ${markers[index]}`)
    if (start < (starts[index - 1] ?? 0)) throw new Error(`Out of order: ${markers[index]}`)
  })
  return starts.map((start, index) => text.slice(start, starts[index + 1]))
}

test("dessein is the default primary agent and OpenCode's general agents are gone", async () => {
  await using bench = await Bench.start()
  const agents = await listAgents(bench)
  const ids = agents.map((agent) => agent.id)

  // The agent list puts the default agent first.
  expect(agents[0]).toMatchObject({ id: "dessein", mode: "primary", hidden: false })
  expect(ids).not.toContain("build")
  expect(ids).not.toContain("plan")
  expect(ids).not.toContain("general")
  expect(agents.find((agent) => agent.id === "explore")).toMatchObject({ mode: "subagent", hidden: true })
})

test("with Dessein's plugin disabled like any internal plugin, OpenCode's agents return", async () => {
  await using bench = await Bench.start({ config: { plugins: ["-dessein"] } })
  const agents = await listAgents(bench)
  const ids = agents.map((agent) => agent.id)

  expect(agents[0]).toMatchObject({ id: "build", mode: "primary" })
  expect(ids).toContain("plan")
  expect(ids).toContain("general")
  expect(ids).not.toContain("dessein")

  bench.model.enqueue(Script.text("Hi"))
  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Hello")
  expect(bench.model.requests[0]?.system.join("\n\n")).not.toContain("You are Dessein")
})

test("dessein's agent prompt and rule files are its OpenCode instructions", async () => {
  await using bench = await Bench.start()
  const agent = (await listAgents(bench))[0]

  // Layers 2 and 3 ride in the agent's `instructions` field, sent exactly as written; `system` stays empty so the
  // base prompt is kept.
  expect(agent?.system).toBeUndefined()
  const instructions = agent?.instructions
  if (typeof instructions !== "object") throw new Error("dessein's instructions are not { selected, unselected }")
  expect(instructions.selected).toStartWith("You are Dessein, an art director who also ships code.")
  // The field holds the small-context rules, which OpenCode can count without compacting a small model; the context
  // hook sends the complete ones to a large model (next test).
  expect(instructions.selected).toContain("# UX principles (condensed)\n")
  expect(instructions.selected).not.toContain("# UX principles\n")
  expect(instructions.unselected).toContain("You are no longer the dessein agent.")
})

test("dessein's agent prompt and rule files follow OpenCode's base prompt, in the order of PROMPTS.md", async () => {
  await using bench = await Bench.start()
  bench.model.enqueue(Script.text("Bonjour"))

  // No agent chosen: the session runs the default agent.
  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Hello")

  // The OpenAI-compatible wire format joins the system parts into one system message.
  const system = bench.model.requests[0]?.system.join("\n\n") ?? ""
  expect(system).toStartWith("You are an AI agent running in")
  const [, , agent, ux, shipping, craft, security] = layers(system, [
    "You are an AI agent running in",
    // OpenCode puts an agent's instructions after its own (environment, date), so switching agents keeps the cached
    // prefix of the session.
    "<env>",
    "You are Dessein, an art director who also ships code.",
    "# UX principles\n",
    "# Shipping\n",
    "# Craft floor (condensed)\n",
    "# Security (condensed)\n",
  ])

  // The frontmatter is translated, not sent: its temperature lands in the request body.
  expect(agent).not.toContain("temperature: 0.3")
  expect(bench.model.requests[0]?.body["temperature"]).toBe(0.3)
  // Complete files: their full rules are there.
  expect(ux).toContain("### FLOW-01")
  expect(ux).toContain("## Condensed")
  expect(shipping).toContain("### BUDG-01 · Budgets enforced in CI")
  // Condensed sections only: the one-line summaries, never the full rules or the sources.
  expect(craft).toContain("TYPE-01 text ≥ 16px running")
  expect(craft).not.toContain("### TYPE-01")
  expect(craft).not.toContain("Distilled, in our own words")
  expect(security).toContain("**A01** 01 deny by default")
  expect(security).not.toContain("### A01")
  // The detection-only list never reaches the main agent.
  expect(system).not.toContain("# Slop tells")
})
