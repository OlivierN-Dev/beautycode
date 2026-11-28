import { afterEach, beforeEach, expect, test } from "bun:test"
import { Bench, Script } from "./index"

const catalogue = "https://models.opencode.ai"

/** Loopback requests (local model servers such as LM Studio or Ollama) never leave the machine. */
function leavesTheMachine(url: string) {
  return !["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname)
}

// The host's `fetch` option only sees what the host routes through it; code that calls the global fetch directly
// would bypass it. This guard records and refuses every global request that would leave the machine.
const globalFetch = globalThis.fetch
let bypassed: string[] = []

beforeEach(() => {
  bypassed = []
  const guarded = (input: Request | string | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input)
    if (!leavesTheMachine(url)) return globalFetch(input, init)
    bypassed.push(url)
    return Promise.reject(new TypeError(`The network test refuses global requests: ${url}`))
  }
  globalThis.fetch = Object.assign(guarded, { preconnect: globalFetch.preconnect })
})

afterEach(() => {
  globalThis.fetch = globalFetch
})

test("the global fetch guard records requests that leave the machine", async () => {
  await expect(fetch("https://example.invalid/probe")).rejects.toThrow("refuses global requests")
  expect(bypassed).toEqual(["https://example.invalid/probe"])
})

test("at startup and through a first turn, the only request leaving the machine is the model catalogue", async () => {
  await using bench = await Bench.start({ host: { models: { fetch: true } } })
  bench.model.enqueue(Script.text("Ready."))
  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Hello")

  const external = bench.outbound.filter(leavesTheMachine)
  expect(external.length).toBeGreaterThan(0)
  expect(new Set(external.map((url) => new URL(url).origin))).toEqual(new Set([catalogue]))
  expect(bypassed).toEqual([])
})
