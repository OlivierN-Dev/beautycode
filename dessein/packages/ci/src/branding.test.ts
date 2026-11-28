import { afterAll, describe, expect, test } from "bun:test"
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { leaks } from "./branding"

// The branding check, driven as CI runs it: a command that exits 0 or 1.
// A fake binary stands in for `dessein` so a test can put any text in its help.
const temporary = mkdtempSync(path.join(tmpdir(), "dessein-branding-"))
afterAll(() => rmSync(temporary, { recursive: true, force: true }))

const rootHelp = `DESCRIPTION
  Dessein command line interface

USAGE
  dessein <subcommand> [flags]

SUBCOMMANDS
  upgrade, update    Upgrade Dessein
  mcp                Manage MCP servers
`
const mcpHelp = `DESCRIPTION
  Manage MCP servers

SUBCOMMANDS
  list    List configured MCP servers
`

function fakeBinary(name: string, help: { root?: string; mcp?: string; list?: string; version?: string } = {}) {
  const dir = path.join(temporary, name)
  const files = {
    root: help.root ?? rootHelp,
    upgrade: "DESCRIPTION\n  Upgrade Dessein, or use the free models of OpenCode Zen\n",
    mcp: help.mcp ?? mcpHelp,
    list: help.list ?? "DESCRIPTION\n  List configured MCP servers\n",
    version: help.version ?? "0.1.0 (opencode 2.4.1)\n",
  }
  mkdirSync(dir, { recursive: true })
  for (const [file, text] of Object.entries(files)) writeFileSync(path.join(dir, file), text)
  // The answers, by arguments, in a script Bun runs; a launcher the platform can execute calls it.
  const answers = {
    "--version": "version",
    "--help": "root",
    "upgrade --help": "upgrade",
    "mcp --help": "mcp",
    "mcp list --help": "list",
  }
  const fake = path.join(dir, "fake.mjs")
  writeFileSync(
    fake,
    `import { readFileSync } from "node:fs"
const answers = ${JSON.stringify(answers)}
const args = process.argv.slice(2).join(" ")
const file = answers[args]
if (file === undefined) {
  process.stderr.write("unexpected arguments: " + args + "\\n")
  process.exit(2)
}
process.stdout.write(readFileSync(${JSON.stringify(dir)} + "/" + file, "utf8"))
`,
  )
  if (process.platform === "win32") {
    const binary = path.join(dir, "dessein.cmd")
    writeFileSync(binary, `@"${process.execPath}" "${fake}" %*\r\n`)
    return binary
  }
  const binary = path.join(dir, "dessein")
  writeFileSync(binary, `#!/bin/sh\nexec "${process.execPath}" "${fake}" "$@"\n`)
  chmodSync(binary, 0o755)
  return binary
}

function check(binary: string) {
  const result = Bun.spawnSync(["bun", path.join(import.meta.dir, "branding.ts")], {
    env: { ...process.env, DESSEIN_BINARY: binary },
    stdout: "pipe",
    stderr: "pipe",
  })
  return { code: result.exitCode, output: result.stdout.toString() + result.stderr.toString() }
}

describe("branding check", () => {
  test("exits 0 when no help output names OpenCode, except OpenCode Zen and the base version", () => {
    const result = check(fakeBinary("clean"))
    expect(result.output).toContain("checked dessein mcp list --help")
    expect(result.output).toContain("checked the home screen")
    expect(result.code).toBe(0)
  }, 120_000)

  test("exits 1 and names the output and line when a sub-command's help says opencode", () => {
    const result = check(fakeBinary("leak", { list: "DESCRIPTION\n  List servers known to opencode\n" }))
    expect(result.code).toBe(1)
    expect(result.output).toContain("dessein mcp list --help")
    expect(result.output).toContain("List servers known to opencode")
  }, 120_000)

  test("exits 1 when --version names OpenCode outside the base version", () => {
    const result = check(fakeBinary("version", { version: "OpenCode 0.1.0 (opencode 2.4.1)\n" }))
    expect(result.code).toBe(1)
  }, 120_000)
})

describe("leaks", () => {
  const frame = (row: string) => ({ source: "the home screen", text: `\n   ${row}   \n  Ask anything…\n` })

  test("finds OpenCode's block-letter wordmark in a home screen frame", () => {
    expect(leaks(frame("█▀▀█ █▀▀█ █▀▀█ █▀▀▄ █▀▀▀ █▀▀█ █▀▀█ █▀▀█"))).toEqual([
      { source: "the home screen", line: "█▀▀█ █▀▀█ █▀▀█ █▀▀▄ █▀▀▀ █▀▀█ █▀▀█ █▀▀█" },
    ])
  })

  test("lets Dessein's wordmark and the OpenCode Zen provider through", () => {
    expect(leaks(frame("█▀▀█ █▀▀█ █▀▀▀ █▀▀▀ █▀▀█ ▀ █▀▀▄  OpenCode Zen"))).toEqual([])
  })
})
