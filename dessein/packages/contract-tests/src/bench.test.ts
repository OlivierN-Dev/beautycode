import { expect, test } from "bun:test"
import path from "node:path"
import { Bench, Script } from "./index"

test("a session receives the scripted reply", async () => {
  await using bench = await Bench.start()
  bench.model.enqueue(Script.text("Hello from the scripted model"))

  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Say hello")

  expect(await bench.assistantText(session.id)).toEqual(["Hello from the scripted model"])
})

test("the scripted model calls a tool and sees every request in full", async () => {
  await using bench = await Bench.start()
  await Bun.write(path.join(bench.directory, "notes.txt"), "The palette is warm.")
  bench.model.enqueue(Script.toolCall("read", { path: "notes.txt" }), Script.text("The notes describe a warm palette."))

  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Read notes.txt")

  const [first, second] = bench.model.requests
  expect(bench.model.requests).toHaveLength(2)
  expect(first?.system.join("\n")).toContain("Help the user")
  expect(first?.tools).toContain("read")
  expect(first?.body.messages.at(-1)).toMatchObject({ role: "user", content: "Read notes.txt" })
  expect(second?.body.messages.find((message) => message.role === "tool")?.content).toEqual(
    expect.stringContaining("The palette is warm."),
  )
  expect(await bench.assistantText(session.id)).toEqual(["", "The notes describe a warm palette."])
})

test("a turn needs no API key and no network access", async () => {
  const original = globalThis.fetch
  const escaped: string[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      escaped.push(input instanceof Request ? input.url : String(input))
      throw new TypeError("Network access is forbidden in contract tests")
    },
    { preconnect: () => undefined },
  )
  try {
    await using bench = await Bench.start()
    bench.model.enqueue(Script.text("Offline reply"))
    const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
    await bench.prompt(session.id, "Are you offline?")

    expect(await bench.assistantText(session.id)).toEqual(["Offline reply"])
    expect(escaped).toEqual([])
  } finally {
    globalThis.fetch = original
  }
})
