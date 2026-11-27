// `bun run check:branding`: fails when a user-visible text names OpenCode.
// Scanned: `dessein --version`, `dessein --help` and every sub-command's help, found by walking the
// SUBCOMMANDS sections, and a text render of the home screen (`dessein/packages/tui/script/home-frame.ts`).
// Allowed: the "OpenCode Zen" provider, and the base version in `--version`.
import path from "node:path"
import { root } from "./repo"

export type Output = { source: string; text: string }
export type Leak = { source: string; line: string }

const allowed = [/OpenCode Zen/g]
// The first row of OpenCode's block-letter wordmark ("open"), which no text search for the name would find.
const wordmark = "█▀▀█ █▀▀█ █▀▀█ █▀▀▄"
const allowedInVersion = [/\(opencode \d+\.\d+\.\d+[^)]*\)/g]

/** The lines of an output that name OpenCode, or draw its wordmark, once the allowed mentions are removed. */
export function leaks(output: Output, extra: RegExp[] = []): Leak[] {
  return output.text
    .split("\n")
    .map((line) => [...allowed, ...extra].reduce((rest, pattern) => rest.replace(pattern, ""), line))
    .filter((line) => /opencode/i.test(line) || line.includes(wordmark))
    .map((line) => ({ source: output.source, line: line.trim() }))
}

/** The sub-command names listed in a help text's SUBCOMMANDS section (first name of each alias list). */
export function subcommands(help: string): string[] {
  const lines = help.split("\n")
  const start = lines.findIndex((line) => line.trim() === "SUBCOMMANDS")
  if (start === -1) return []
  const names: string[] = []
  for (const line of lines.slice(start + 1)) {
    if (!/^\s+\S/.test(line)) break
    const name = line.trim().split(/[\s,]/)[0]
    if (name) names.push(name)
  }
  return names
}

type Exec = (args: string[]) => { code: number; text: string }

/** Every help output reachable from `dessein --help`, depth first. */
export function helpOutputs(exec: Exec, parent: string[] = []): Output[] {
  const args = [...parent, "--help"]
  const result = exec(args)
  const source = ["dessein", ...args].join(" ")
  if (result.code !== 0) throw new Error(`${source} exited with ${result.code}:\n${result.text}`)
  return [
    { source, text: result.text },
    ...subcommands(result.text).flatMap((name) => helpOutputs(exec, [...parent, name])),
  ]
}

function homeScreen(): Output {
  const result = Bun.spawnSync(["bun", "script/home-frame.ts"], {
    cwd: path.join(root, "dessein/packages/tui"),
    stdout: "pipe",
    stderr: "pipe",
  })
  if (result.exitCode !== 0) throw new Error(`the home screen render failed:\n${result.stderr.toString()}`)
  return { source: "the home screen", text: result.stdout.toString() }
}

function main() {
  const binary = process.env.DESSEIN_BINARY ?? path.join(root, "packages/cli/dist/dessein-linux-x64/bin/dessein")
  const exec: Exec = (args) => {
    const result = Bun.spawnSync([binary, ...args], {
      stdout: "pipe",
      stderr: "pipe",
      env: { ...process.env, NO_COLOR: "1" },
    })
    return { code: result.exitCode, text: result.stdout.toString() + result.stderr.toString() }
  }
  const version = exec(["--version"])
  const outputs = [...helpOutputs(exec), homeScreen()]
  const found = [
    ...leaks({ source: "dessein --version", text: version.text }, allowedInVersion),
    ...outputs.flatMap((output) => leaks(output)),
  ]
  for (const output of ["dessein --version", ...outputs.map((output) => output.source)])
    console.log(`branding: checked ${output}`)
  if (found.length === 0) {
    console.log(`branding: no OpenCode name in ${outputs.length + 1} outputs`)
    return 0
  }
  for (const leak of found) console.error(`branding: ${leak.source}: ${leak.line}`)
  console.error(`branding: ${found.length} line(s) name OpenCode`)
  return 1
}

if (import.meta.main) process.exit(main())
