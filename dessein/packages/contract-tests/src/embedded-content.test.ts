import { agents, directions, rules, templates } from "@dessein/plugin/content"
import { expect, test } from "bun:test"
import { rename } from "node:fs/promises"
import path from "node:path"
import { Bench, Script } from "./index"

// The content folders the plugin embeds (dessein/agents, rules, directions, templates), each with where the test
// moves it.
const folders = ["agents", "rules", "directions", "templates"].map((name) => {
  const folder = path.resolve(import.meta.dir, "../../..", name)
  return { folder, moved: `${folder}.moved-by-contract-test` }
})

// A Windows checkout with `core.autocrlf` turns the content files into CRLF; the agent frontmatter parser and the
// templates copied into a project expect LF.
test("embedded texts use LF line endings whatever the checkout's", () => {
  const texts = [agents, rules, directions, templates].flatMap((group) => Object.entries(group))
  expect(texts.filter(([, text]) => text.includes("\r")).map(([name]) => name)).toEqual([])
})

// The bench imports the plugin when this file loads, as the binary bundles it; the folders move only afterwards, so
// a text read from disk at startup or during a turn would be missing.
test("agent, rule, direction and template texts come from the build, not from files read at runtime", async () => {
  await Promise.all(folders.map(({ folder, moved }) => rename(folder, moved)))
  try {
    await using bench = await Bench.start()
    bench.model.enqueue(Script.text("Bonjour"))
    const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
    await bench.prompt(session.id, "Hello")

    const system = bench.model.requests[0]?.system.join("\n\n") ?? ""
    expect(system).toContain("You are Dessein, an art director who also ships code.")
    expect(system).toContain("# UX principles\n")
    expect(system).toContain("# Security (condensed)\n")

    expect(Object.keys(directions).sort()).toEqual([
      "_template",
      "contemporary-brutalist",
      "swiss-editorial",
      "warm-craft",
    ])
    expect(directions["swiss-editorial"]).toContain("slug: swiss-editorial\n")
    expect(Object.keys(templates).sort()).toEqual([
      "BRIEF.md",
      "DECISIONS.md",
      "DESIGN.md",
      "SCREENS.md",
      "dessein.schema.json",
      "state.schema.json",
    ])
    expect(templates["BRIEF.md"]).toStartWith("# Brief — <Produit>\n")
    expect(templates["state.schema.json"]).toContain('"title": "dessein/state.json"')
  } finally {
    await Promise.all(folders.map(({ folder, moved }) => rename(moved, folder)))
  }
})
