import { expect, test } from "bun:test"
import { Bench, Script } from "./index"

const catalogue = "https://models.opencode.ai"

/** Loopback requests (local model servers such as LM Studio or Ollama) never leave the machine. */
function leavesTheMachine(url: string) {
  return !["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname)
}

test("at startup and through a first turn, the only request leaving the machine is the model catalogue", async () => {
  await using bench = await Bench.start({ host: { models: { fetch: true } } })
  bench.model.enqueue(Script.text("Ready."))
  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Hello")

  const external = bench.outbound.filter(leavesTheMachine)
  expect(external.length).toBeGreaterThan(0)
  expect(new Set(external.map((url) => new URL(url).origin))).toEqual(new Set([catalogue]))
})
