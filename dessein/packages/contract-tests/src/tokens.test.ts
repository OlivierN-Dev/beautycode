import { expect, test } from "bun:test"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { Bench, Script } from "./index"

const tokens = {
  color: {
    $type: "color",
    paper: { $value: "#ffffff" },
    surface: { $value: "{color.paper}" },
    ink: { $value: "#1c1917" },
    muted: { $value: "#777777" },
  },
  space: { $type: "dimension", md: { $value: "1rem" } },
}

async function project(bench: Bench.Bench) {
  await mkdir(path.join(bench.directory, "dessein"))
  await writeFile(path.join(bench.directory, "dessein", "tokens.json"), JSON.stringify(tokens, null, 2))
}

/** The content of each tool result the simulated model received, in order. */
const toolResults = (bench: Bench.Bench) =>
  bench.model.requests.flatMap((request) =>
    request.body.messages.filter((message) => message.role === "tool").map((message) => String(message.content)),
  )

const pairs = [
  { foreground: "color.ink", background: "color.surface", use: "body" },
  { foreground: "color.muted", background: "color.surface", use: "body" },
  { foreground: "color.muted", background: "color.surface", use: "large" },
]

test("the model calls palette_check on the project's tokens.json and gets a ratio and verdict per pair", async () => {
  await using bench = await Bench.start()
  await project(bench)
  bench.model.enqueue(Script.toolCall("palette_check", { pairs }), Script.text("Checked"))

  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Check the palette")

  expect(bench.model.requests[0]?.tools).toContain("palette_check")
  const [result] = toolResults(bench)
  expect(JSON.parse(result ?? "null")).toEqual({
    pass: false,
    pairs: [
      { foreground: "color.ink", background: "color.surface", use: "body", ratio: 17.49, required: 4.5, pass: true },
      // #777777 on white = 4.48: fails body text, passes large text.
      { foreground: "color.muted", background: "color.surface", use: "body", ratio: 4.48, required: 4.5, pass: false },
      { foreground: "color.muted", background: "color.surface", use: "large", ratio: 4.48, required: 3, pass: true },
    ],
  })
})

test("the model calls tokens_export and tokens.css and the Tailwind theme appear in the project", async () => {
  await using bench = await Bench.start()
  await project(bench)
  bench.model.enqueue(Script.toolCall("tokens_export"), Script.text("Exported"))

  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Export the tokens")

  expect(JSON.parse(toolResults(bench)[0] ?? "null")).toEqual({
    files: ["dessein/tokens.css", "dessein/tokens.tailwind.css"],
    unmapped: [],
  })
  const css = await readFile(path.join(bench.directory, "dessein", "tokens.css"), "utf8")
  const theme = await readFile(path.join(bench.directory, "dessein", "tokens.tailwind.css"), "utf8")
  expect(css).toContain("--color-surface: var(--color-paper);")
  expect(theme).toContain("@theme {")
  expect(theme).toContain("--color-surface: #ffffff;")
  expect(theme).toContain("--spacing-md: 1rem;")
})

test("an invalid tokens.json comes back to the model with the token path", async () => {
  await using bench = await Bench.start()
  await mkdir(path.join(bench.directory, "dessein"))
  await writeFile(
    path.join(bench.directory, "dessein", "tokens.json"),
    JSON.stringify({ color: { $type: "color", text: { $value: "{color.inc}" } } }),
  )
  bench.model.enqueue(Script.toolCall("tokens_export"), Script.text("Failed"))

  const session = await bench.opencode.sessions.create({ location: { directory: bench.directory } })
  await bench.prompt(session.id, "Export the tokens")

  expect(JSON.parse(toolResults(bench)[0] ?? "null").error.message).toBe(
    'dessein/tokens.json is invalid:\n- color.text: Alias "{color.inc}" points to no token',
  )
  expect(await Bun.file(path.join(bench.directory, "dessein", "tokens.css")).exists()).toBe(false)
})

test("palette_check is permitted for the art-director, which cannot run shell commands", async () => {
  // Shell denied in config too, so the test holds whether or not the plugin registers the art-director yet.
  await using bench = await Bench.start({
    config: {
      agents: {
        title: { model: "bench/title" },
        "art-director": { mode: "subagent", permissions: [{ action: "shell", resource: "*", effect: "deny" }] },
      },
    },
  })
  await project(bench)
  bench.model.enqueue(Script.toolCall("palette_check", { pairs: pairs.slice(0, 1) }), Script.text("Checked"))

  const agents = (await bench.opencode.agent.list({ location: { directory: bench.directory } })).data
  const director = agents.find((agent) => agent.id === "art-director")
  expect(director?.permissions).toContainEqual({ action: "palette_check", resource: "*", effect: "allow" })
  expect(director?.permissions).toContainEqual({ action: "shell", resource: "*", effect: "deny" })

  const session = await bench.opencode.sessions.create({
    agent: "art-director",
    location: { directory: bench.directory },
  })
  await bench.prompt(session.id, "Check the palette")

  const tools = bench.model.requests[0]?.tools ?? []
  expect(tools).toContain("palette_check")
  expect(tools).not.toContain("shell")
  expect(JSON.parse(toolResults(bench)[0] ?? "null")).toMatchObject({ pass: true, pairs: [{ pass: true }] })
})
