import { expect, test } from "bun:test"
import { Bench, Script } from "./index"

type Entry = Awaited<ReturnType<Bench.Bench["opencode"]["config"]["get"]>>[number]
type Document = Extract<Entry, { type: "document" }>
type Info = Document["info"]

/** The value a key resolves to: the highest-priority document that sets it wins, as in core's `Config.latest`. */
function resolved<K extends keyof Info>(entries: ReadonlyArray<Entry>, key: K): Info[K] | undefined {
  return entries.findLast((entry): entry is Document => entry.type === "document" && entry.info[key] !== undefined)
    ?.info[key]
}

async function firstSystemPrompt(bench: Bench.Bench) {
  bench.model.enqueue(Script.text("Noted."))
  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Which conventions apply?")
  return bench.model.requests[0]?.system.join("\n\n") ?? ""
}

test("with no config file, nothing is sent about the user by default", async () => {
  await using bench = await Bench.start()
  const entries = await bench.opencode.config.get({ location: { directory: bench.directory } })

  expect(resolved(entries, "update")).toBe("disable")
  expect(resolved(entries, "share")).toBe("disabled")
  expect(resolved(entries, "automations")).toBe(false)
  expect(entries.flatMap((entry) => (entry.type === "document" ? (entry.info.plugins ?? []) : []))).toContain(
    "-opencode.browser",
  )
  const plugins = await bench.opencode.plugin.list({ location: { directory: bench.directory } })
  expect(plugins.data.map((plugin) => plugin.id)).not.toContain("opencode.browser")
})

test("Claude compatibility is off: a project CLAUDE.md does not reach the prompt", async () => {
  await using bench = await Bench.start({ files: { "CLAUDE.md": "Claude-only convention: tabs." } })

  expect(await firstSystemPrompt(bench)).not.toContain("Claude-only convention")
})

test("the project AGENTS.md still reaches the prompt", async () => {
  await using bench = await Bench.start({ files: { "AGENTS.md": "Shared convention: spaces." } })

  expect(await firstSystemPrompt(bench)).toContain("Shared convention: spaces.")
})

test("a user setting replaces a default", async () => {
  await using bench = await Bench.start({ config: { share: "manual" } })
  const entries = await bench.opencode.config.get({ location: { directory: bench.directory } })

  expect(resolved(entries, "share")).toBe("manual")
})
