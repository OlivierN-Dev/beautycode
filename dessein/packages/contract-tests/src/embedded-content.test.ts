import { expect, test } from "bun:test"
import { rename } from "node:fs/promises"
import path from "node:path"
import { Bench, Script } from "./index"

// dessein/agents and dessein/rules, the content folders the plugin embeds, each with where the test moves it.
const folders = ["agents", "rules"].map((name) => {
  const folder = path.resolve(import.meta.dir, "../../..", name)
  return { folder, moved: `${folder}.moved-by-contract-test` }
})

// The bench imports the plugin when this file loads, as the binary bundles it; the folders move only afterwards, so
// a text read from disk at startup or during a turn would be missing.
test("agent and rule texts come from the build, not from files read at runtime", async () => {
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
  } finally {
    await Promise.all(folders.map(({ folder, moved }) => rename(moved, folder)))
  }
})
