import { readFile } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "bun:test"
import { Bench, Script } from "./index"

const listAgents = async (bench: Bench.Bench) =>
  (await bench.opencode.agent.list({ location: { directory: bench.directory } })).data

const exists = (file: string) => Bun.file(file).exists()

test("dessein-plan is a second primary agent, after the default dessein", async () => {
  await using bench = await Bench.start()
  const agents = await listAgents(bench)
  const primaries = agents.filter((agent) => agent.mode === "primary" && !agent.hidden).map((agent) => agent.id)

  expect(primaries).toEqual(["dessein", "dessein-plan"])
})

test("dessein-plan receives its prompt, the UX principles in full and the other rules condensed", async () => {
  await using bench = await Bench.start()
  bench.model.enqueue(Script.text("Parlons du produit."))
  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.opencode.sessions.switchAgent({ sessionID: session.id, agent: "dessein-plan" })
  await bench.prompt(session.id, "Hello")

  const system = bench.model.requests[0]?.system.join("\n\n") ?? ""
  expect(system).toContain("You are Dessein in plan mode")
  expect(system).not.toContain("You are Dessein, an art director who also ships code.")
  expect(system).toContain("# UX principles\n")
  for (const title of ["Shipping", "Craft floor", "Security"]) {
    expect(system).toContain(`# ${title} (condensed)\n`)
    expect(system).not.toContain(`# ${title}\n`)
  }
  expect(system).not.toContain("# Slop tells")
  expect(bench.model.requests[0]?.body["temperature"]).toBe(0.3)
})

test("dessein-plan writes the brief and the decision log, and nothing else", async () => {
  await using bench = await Bench.start()
  bench.model.enqueue(
    Script.toolCall("write", { path: "dessein/BRIEF.md", content: "# Brief — Atelier\n" }),
    Script.toolCall("write", { path: "dessein/DECISIONS.md", content: "2026-11-28 · French first · user · none\n" }),
    Script.toolCall("write", { path: "src/app.ts", content: "export {}\n" }),
    Script.toolCall("write", { path: "dessein/DESIGN.md", content: "# Design\n" }),
    Script.text("Le brief est prêt."),
  )
  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.opencode.sessions.switchAgent({ sessionID: session.id, agent: "dessein-plan" })
  await bench.prompt(session.id, "Write the brief")

  expect(await readFile(path.join(bench.directory, "dessein/BRIEF.md"), "utf8")).toBe("# Brief — Atelier\n")
  expect(await exists(path.join(bench.directory, "dessein/DECISIONS.md"))).toBe(true)
  expect(await exists(path.join(bench.directory, "src/app.ts"))).toBe(false)
  expect(await exists(path.join(bench.directory, "dessein/DESIGN.md"))).toBe(false)
  expect(await bench.assistantText(session.id)).toContain("Le brief est prêt.")
})

test("dessein-plan cannot run commands or delegate, and may ask the user", async () => {
  await using bench = await Bench.start()
  const plan = (await listAgents(bench)).find((agent) => agent.id === "dessein-plan")
  const last = (action: string) =>
    plan?.permissions.findLast((rule) => rule.action === action && rule.resource === "*")?.effect

  expect(last("shell")).toBe("deny")
  expect(last("subagent")).toBe("deny")
  expect(last("edit")).toBe("deny")
  expect(last("question")).toBe("allow")
})
