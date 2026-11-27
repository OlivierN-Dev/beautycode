import { expect, test } from "bun:test"
import { Bench, Script } from "./index"

test("the first line of the base prompt names Dessein, not OpenCode", async () => {
  await using bench = await Bench.start()
  bench.model.enqueue(Script.text("Hi."))
  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Hello")

  const firstLine = bench.model.requests[0]?.system.join("\n\n").split("\n")[0]
  expect(firstLine).toContain("running in Dessein")
  expect(firstLine).not.toContain("OpenCode")
})
