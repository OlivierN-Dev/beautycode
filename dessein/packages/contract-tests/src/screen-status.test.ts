import { expect, test } from "bun:test"
import path from "node:path"
import { Bench, Script } from "./index"

const EVENT = "rpc.dessein.state.changed"

/** Collects the `rpc.dessein.state.changed` payloads of the server event stream until `stop` is called. */
function watchStateChanges(bench: Bench.Bench) {
  const controller = new AbortController()
  const received: unknown[] = []
  const iterator = bench.opencode.events.subscribe({ signal: controller.signal })[Symbol.asyncIterator]()
  const connected = iterator.next()
  const loop = (async () => {
    await connected
    try {
      for (;;) {
        const next = await iterator.next()
        if (next.done) return
        if (next.value.type === EVENT) received.push(next.value.data)
      }
    } catch (error) {
      if (!controller.signal.aborted) throw error
    }
  })()
  return {
    connected,
    received,
    /** Waits until `count` events arrived, or fails after a short timeout. */
    async until(count: number) {
      const deadline = Date.now() + 5_000
      while (received.length < count) {
        if (Date.now() > deadline) throw new Error(`Received ${received.length} ${EVENT} events, expected ${count}`)
        await Bun.sleep(10)
      }
    },
    async stop() {
      controller.abort()
      await loop
    },
  }
}

const pilot = {
  version: 1,
  gates: { direction: "pending", pilot: "pending" },
  screens: [{ id: "bookings-list", mode: "operate", step: "spec", round: 0, verdict: null }],
}

test("screen_status publishes the new state as rpc.dessein.state.changed", async () => {
  await using bench = await Bench.start()
  const watch = watchStateChanges(bench)
  await watch.connected

  bench.model.enqueue(
    Script.toolCall("screen_status", { screen: "bookings-list", event: { mode: "operate", step: "spec", round: 0 } }),
    Script.text("Recorded."),
  )
  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Start the bookings list")

  await watch.until(1)
  await watch.stop()
  expect(watch.received).toEqual([pilot])
})

const getState = async (bench: Bench.Bench) =>
  // A client calls a method by the RPC id and the method name, in the project's Location.
  (
    await bench.opencode.rpc.call({
      rpcID: "dessein",
      method: "state.get",
      input: {},
      location: { directory: bench.directory },
    })
  ).output

const stateFile = (bench: Bench.Bench) => Bun.file(path.join(bench.directory, "dessein", "state.json"))

test("state.get returns the state screen_status recorded, and dessein/state.json holds the same", async () => {
  await using bench = await Bench.start()
  bench.model.enqueue(
    Script.toolCall("screen_status", { screen: "bookings-list", event: { mode: "operate", step: "spec" } }),
    Script.toolCall("screen_status", { screen: "bookings-list", event: { step: "review", round: 1, verdict: "REVISE" } }),
    Script.text("Recorded."),
  )
  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Review the bookings list")

  const expected = {
    version: 1,
    gates: { direction: "pending", pilot: "pending" },
    screens: [{ id: "bookings-list", mode: "operate", step: "review", round: 1, verdict: "REVISE" }],
  }
  expect(await getState(bench)).toEqual(expected)
  expect(await stateFile(bench).json()).toEqual(expected)
})

/** Text of the last tool result the simulated model received. */
const lastToolResult = (bench: Bench.Bench) => {
  const messages = bench.model.requests.at(-1)?.body["messages"]
  if (!Array.isArray(messages)) return ""
  const tool: unknown = messages.findLast((message: { role?: unknown }) => message.role === "tool")
  return JSON.stringify(tool)
}

test("an update that breaks the state schema is refused: nothing is written and no event is emitted", async () => {
  await using bench = await Bench.start()
  const watch = watchStateChanges(bench)
  await watch.connected

  bench.model.enqueue(
    Script.toolCall("screen_status", { screen: "bookings-list", event: { mode: "operate", step: "spec", round: 0 } }),
    // A new screen needs its surface mode.
    Script.toolCall("screen_status", { screen: "checkout", event: { step: "spec" } }),
    Script.text("Refused."),
  )
  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Start the bookings list, then the checkout")

  expect(lastToolResult(bench)).toContain("does not match the state schema")
  expect(await stateFile(bench).json()).toEqual(pilot)
  expect(await getState(bench)).toEqual(pilot)
  // Events are published before the tool returns, so a second one would have arrived by now.
  await watch.until(1)
  await Bun.sleep(100)
  await watch.stop()
  expect(watch.received).toEqual([pilot])
})
