import { expect, test } from "bun:test"
import { Bench } from "./index"

const listAgents = async (bench: Bench.Bench) =>
  (await bench.opencode.agent.list({ location: { directory: bench.directory } })).data

type Rule = { readonly action: string; readonly resource: string; readonly effect: string }

/** The effect of an agent's ordered rules on an action, for any resource: the last matching rule wins. */
const effectOf = (rules: readonly Rule[], action: string) =>
  rules.findLast((rule) => (rule.action === action || rule.action === "*") && rule.resource === "*")?.effect

test("the MVP subagents are registered as subagents and backend is not", async () => {
  await using bench = await Bench.start()
  const agents = await listAgents(bench)

  for (const id of ["art-director", "ux-architect", "ui-builder", "critic", "reviewer"])
    expect(agents.find((agent) => agent.id === id)).toMatchObject({ id, mode: "subagent", hidden: false })
  expect(agents.map((agent) => agent.id)).not.toContain("backend")
})

test("the tool restrictions of each prompt file become permission rules", async () => {
  await using bench = await Bench.start()
  const agents = await listAgents(bench)
  const rules = (id: string) => agents.find((agent) => agent.id === id)?.permissions ?? []

  // critic.md: write, edit and bash are off. V2 names them `edit` (write and patch included) and `shell`.
  expect(effectOf(rules("critic"), "edit")).toBe("deny")
  expect(effectOf(rules("critic"), "shell")).toBe("deny")
  // reviewer.md runs the checks: no edits, but its shell stays.
  expect(effectOf(rules("reviewer"), "edit")).toBe("deny")
  expect(effectOf(rules("reviewer"), "shell")).not.toBe("deny")
  // art-director.md and ux-architect.md: no shell, but they write their documents.
  for (const id of ["art-director", "ux-architect"]) {
    expect(effectOf(rules(id), "shell")).toBe("deny")
    expect(effectOf(rules(id), "edit")).not.toBe("deny")
  }
  // ui-builder.md has no restriction.
  expect(effectOf(rules("ui-builder"), "shell")).not.toBe("deny")
  expect(effectOf(rules("ui-builder"), "edit")).not.toBe("deny")
})
